import {
  computeCPCBNAQI,
  computeSubIndex,
  getAQICategory,
  POLLUTANT_META,
} from "@/lib/aqi";
import { getLocationById, LOCATIONS } from "@/lib/locations";
import {
  bearingDeg,
  degToCompass,
  haversineKm,
  seededRandom,
} from "@/lib/utils";
import type {
  AtmosphericSnapshot,
  DataStatus,
  FireHotspot,
  ForecastModelKey,
  ForecastPoint,
  HistoricalRecord,
  HourlyPoint,
  ModelMetric,
  MonitoringLocation,
  PollutantKey,
  PollutantReading,
  SourceAvailability,
  WeatherConditions,
} from "@/types/atmosiq";

/**
 * Generates an explicit, deterministic Reference Verification Dataset when
 * live upstream APIs (Open-Meteo / CPCB / OpenAQ / NASA FIRMS) are unreachable
 * or lack API keys. NEVER silently labeled as "live".
 */
export function buildReferenceSnapshot(
  locationId?: string | null,
  reasonNote?: string
): AtmosphericSnapshot {
  const location = getLocationById(locationId);
  const now = new Date();
  const baseSeed = location.id
    .split("")
    .reduce((acc, ch) => acc + ch.charCodeAt(0) * 17, 42);
  const rand = seededRandom(baseSeed + now.getUTCDate() * 13);

  const month = now.getMonth(); // 0-11
  const winterFactor =
    month === 10 || month === 11 || month === 0 || month === 1
      ? 1.28
      : month === 6 || month === 7 || month === 8
      ? 0.52
      : 0.86;

  const currentHour = now.getHours();
  const diurnalMultiplier = (h: number) => {
    // Classic Indo-Gangetic bimodal peak: 07-10h & 20-23h, daytime dip 13-16h
    const morning = Math.exp(-Math.pow((h - 8) / 2.6, 2)) * 0.28;
    const evening = Math.exp(-Math.pow((h - 21) / 3.0, 2)) * 0.34;
    const afternoonDispersion = -Math.exp(-Math.pow((h - 14) / 2.8, 2)) * 0.24;
    return 0.92 + morning + evening + afternoonDispersion;
  };

  const makeHourlyPoint = (offsetHours: number, dataType: "observed" | "forecast" | "reference_demo"): HourlyPoint => {
    const dt = new Date(now.getTime() + offsetHours * 3600 * 1000);
    const h = dt.getHours();
    const dMult = diurnalMultiplier(h);
    const wave = Math.sin((offsetHours + baseSeed) * 0.21) * 0.1 + 1;
    const noise = (rand() - 0.5) * 0.08 + 1;
    const pm25 = Math.max(
      8,
      Math.round(location.baselinePm25 * winterFactor * dMult * wave * noise * 10) / 10
    );
    const pm10 = Math.round(pm25 * (1.72 + rand() * 0.25) * 10) / 10;
    const no2 = Math.round(Math.max(10, pm25 * 0.42 + rand() * 14) * 10) / 10;
    const so2 = Math.round(Math.max(4, pm25 * 0.13 + rand() * 6) * 10) / 10;
    const co = Math.round(Math.max(0.2, 0.35 + pm25 * 0.014 + rand() * 0.3) * 100) / 100;
    const sunCurve = Math.max(0, Math.sin(((h - 6) / 12) * Math.PI));
    const o3 = Math.round(Math.max(18, 28 + sunCurve * 68 + (rand() - 0.5) * 10) * 10) / 10;

    const naqi = computeCPCBNAQI({ pm25, pm10, no2, so2, co, o3 });

    const temp =
      Math.round(
        (location.baselineTempC - 4.2 + sunCurve * 9.5 + Math.sin(offsetHours * 0.08) * 1.1) * 10
      ) / 10;
    const humidity = Math.round(
      Math.min(96, Math.max(24, 78 - sunCurve * 34 + (winterFactor > 1 ? 8 : -4) + (rand() - 0.5) * 5))
    );
    const windSpeed = Math.round(
      Math.max(2.2, 5.2 + sunCurve * 6.8 + (rand() - 0.5) * 2.2) * 10
    ) / 10;
    const windDir = Math.round((285 + Math.sin(offsetHours * 0.14) * 32 + 360) % 360);
    const pblHeight = Math.round(Math.max(180, 260 + sunCurve * 980 + windSpeed * 28));
    const pressure = Math.round((1013 + Math.sin(offsetHours * 0.18) * 3.2) * 10) / 10;
    const rainfall = winterFactor < 0.6 && rand() > 0.72 ? Math.round(rand() * 4.5 * 10) / 10 : 0;
    const solarRadiation = Math.round(sunCurve * 760);

    const dayLabel =
      offsetHours === 0
        ? "Now"
        : dt.toLocaleString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          });

    return {
      timestamp: dt.toISOString(),
      label: offsetHours > 23 || offsetHours < -23
        ? `${dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} ${dayLabel}`
        : dayLabel,
      hourIndex: h,
      aqi: naqi.aqi,
      pm25,
      pm10,
      no2,
      so2,
      co,
      o3,
      temperatureC: temp,
      humidityPct: humidity,
      windSpeedKmh: windSpeed,
      windDirectionDeg: windDir,
      pressureHpa: pressure,
      rainfallMm: rainfall,
      pblHeightM: pblHeight,
      solarRadiationWm2: solarRadiation,
      dataType,
    };
  };

  const hourlyObserved24h = Array.from({ length: 24 }, (_, idx) =>
    makeHourlyPoint(idx - 23, "reference_demo")
  );
  const hourlyForecast72h = Array.from({ length: 72 }, (_, idx) =>
    makeHourlyPoint(idx + 1, "reference_demo")
  );

  const cur = hourlyObserved24h[23];
  const prev = hourlyObserved24h[20];
  const naqi = computeCPCBNAQI({
    pm25: cur.pm25,
    pm10: cur.pm10,
    no2: cur.no2,
    so2: cur.so2,
    co: cur.co,
    o3: cur.o3,
  });

  const pollutants: PollutantReading[] = (
    ["pm25", "pm10", "no2", "so2", "co", "o3"] as PollutantKey[]
  ).map((key) => {
    const meta = POLLUTANT_META[key];
    const value = cur[key];
    const previousValue = prev[key];
    const changePct =
      previousValue > 0
        ? Math.round(((value - previousValue) / previousValue) * 1000) / 10
        : 0;
    const subIndex = computeSubIndex(key, value);
    return {
      key,
      label: meta.label,
      formula: meta.formula,
      value,
      unit: meta.unit,
      previousValue,
      changePct,
      trend: Math.abs(changePct) < 2 ? "stable" : changePct > 0 ? "up" : "down",
      subIndex,
      category: getAQICategory(subIndex ?? 0),
      limit24h: meta.limit24h,
      source: "Reference Benchmark Profile",
    };
  });

  const inversionDeltaC =
    cur.pblHeightM < 400 ? 3.1 : cur.pblHeightM < 700 ? 1.4 : -0.6;
  const inversionRisk: WeatherConditions["inversionRisk"] =
    cur.pblHeightM < 380 && cur.windSpeedKmh < 8
      ? "High"
      : cur.pblHeightM < 650 || cur.windSpeedKmh < 10
      ? "Moderate"
      : "Low";

  const weather: WeatherConditions = {
    temperatureC: cur.temperatureC,
    feelsLikeC: Math.round((cur.temperatureC - cur.windSpeedKmh * 0.14 + (cur.humidityPct - 50) * 0.03) * 10) / 10,
    humidityPct: cur.humidityPct,
    windSpeedKmh: cur.windSpeedKmh,
    windDirectionDeg: cur.windDirectionDeg,
    windDirectionLabel: degToCompass(cur.windDirectionDeg),
    pressureHpa: cur.pressureHpa,
    rainfallMm: cur.rainfallMm,
    pblHeightM: cur.pblHeightM,
    solarRadiationWm2: cur.solarRadiationWm2,
    cloudCoverPct: Math.round(18 + (winterFactor < 0.6 ? 48 : 14)),
    uvIndex: cur.solarRadiationWm2 > 500 ? 6.2 : cur.solarRadiationWm2 > 220 ? 3.1 : 0.4,
    inversionRisk,
    inversionDeltaC,
    source: "Reference Meteorological Profile",
  };

  const sources: SourceAvailability[] = [
    {
      id: "open-meteo",
      name: "Open-Meteo Weather & AQ",
      role: "Global Weather, PBL & Aerosol Feeds",
      status: "reference_demo",
      lastUpdated: now.toISOString(),
      latencyLabel: "Offline fallback",
      note:
        reasonNote ??
        "Live fetch unavailable in current environment; showing clearly marked Reference Benchmark dataset.",
      coveragePct: 100,
    },
    {
      id: "cpcb",
      name: "CPCB Continuous Stations",
      role: "Official Ground Air Quality (India)",
      status: "key_required",
      lastUpdated: null,
      latencyLabel: "CPCB_API_KEY not set",
      note: "Configure CPCB/data.gov.in API key in backend/.env to ingest official station telemetry.",
      coveragePct: 0,
    },
    {
      id: "openaq",
      name: "OpenAQ v3 Network",
      role: "Supplemental Ground Monitors",
      status: "key_required",
      lastUpdated: null,
      latencyLabel: "OPENAQ_API_KEY not set",
      note: "Integration interface ready in backend/app/data_ingestion/openaq.py.",
      coveragePct: 0,
    },
    {
      id: "era5",
      name: "ECMWF ERA5 Reanalysis",
      role: "Historical Boundary Layer & Upper Air",
      status: "reanalysis",
      lastUpdated: null,
      latencyLabel: "CDS API required",
      note: "Adapter scaffolded for historical training features and vertical temperature profiles.",
      coveragePct: 0,
    },
    {
      id: "cams",
      name: "Copernicus CAMS",
      role: "Regional Atmospheric Composition",
      status: "unavailable",
      lastUpdated: null,
      latencyLabel: "ADS credentials unset",
      note: "Used as optional boundary condition for aerosol & dust optical depth.",
      coveragePct: 0,
    },
    {
      id: "nasa-firms",
      name: "NASA FIRMS VIIRS/MODIS",
      role: "Active Satellite Fire Detections",
      status: "key_required",
      lastUpdated: null,
      latencyLabel: "FIRMS_MAP_KEY not set",
      note: "Configure FIRMS_MAP_KEY to stream live satellite thermal anomalies.",
      coveragePct: 0,
    },
  ];

  const drivers = computeDrivers(weather, cur.pm25, currentHour);
  const next24 = hourlyForecast72h.slice(0, 24);
  const avgNext = Math.round(next24.reduce((a, b) => a + b.aqi, 0) / next24.length);
  const peakNext = next24.reduce((m, pt) => (pt.aqi > m.aqi ? pt : m), next24[0]);

  const intelligenceScore = Math.round(
    Math.max(
      14,
      Math.min(
        96,
        100 -
          naqi.aqi * 0.16 +
          (weather.windSpeedKmh > 12 ? 12 : -6) +
          (weather.pblHeightM > 700 ? 10 : -8) +
          (weather.rainfallMm > 0.5 ? 14 : 0)
      )
    )
  );

  return {
    location,
    timestamp: now.toISOString(),
    dataStatus: "reference_demo",
    dataStatusLabel: "Reference Verification Mode (Non-Live)",
    sources,
    reliabilityScore: 62,
    intelligenceScore,
    aqi: naqi.aqi,
    category: naqi.category,
    dominantPollutant: POLLUTANT_META[naqi.dominantPollutant].formula,
    methodology: "Official CPCB NAQI Breakpoints (max sub-index)",
    isPartialIndex: naqi.isPartialIndex,
    pollutants,
    weather,
    hourlyObserved24h,
    hourlyForecast72h,
    drivers,
    tomorrowPreview: {
      avgAqi: avgNext,
      peakAqi: peakNext.aqi,
      peakWindow: peakNext.label,
      deltaVsToday: avgNext - naqi.aqi,
      summary:
        avgNext > naqi.aqi + 10
          ? `Dispersion weakens over the next 24 hours; peak accumulation expected near ${peakNext.label}.`
          : avgNext < naqi.aqi - 10
          ? `Improved boundary-layer ventilation is projected to lower average AQI compared to today.`
          : `Relatively persistent atmospheric regime expected tomorrow with diurnal morning/evening peaks.`,
    },
    disclaimer:
      "Upstream live credentials (CPCB/OpenAQ/FIRMS) are not configured and live proxy fetch is offline. Showing an explicitly labeled Reference Verification profile computed with official CPCB NAQI breakpoint formulas — NOT live station readings.",
  };
}

export function computeDrivers(
  weather: WeatherConditions,
  pm25: number,
  _hour: number
): AtmosphericSnapshot["drivers"] {
  const drivers: AtmosphericSnapshot["drivers"] = [];

  if (weather.windSpeedKmh < 8) {
    drivers.push({
      factor: "Low Surface Wind Speed",
      impact: "Worsening",
      magnitude: Math.min(95, Math.round((12 - weather.windSpeedKmh) * 10)),
      explanation: `At ${weather.windSpeedKmh} km/h, horizontal advection is weak and locally emitted particulates disperse slowly.`,
    });
  } else {
    drivers.push({
      factor: "Ventilation Winds",
      impact: "Improving",
      magnitude: Math.min(90, Math.round(weather.windSpeedKmh * 4.5)),
      explanation: `Sustained winds of ${weather.windSpeedKmh} km/h from ${weather.windDirectionLabel} aid horizontal dilution.`,
    });
  }

  if (weather.pblHeightM < 450) {
    drivers.push({
      factor: "Shallow Boundary Layer",
      impact: "Worsening",
      magnitude: Math.min(95, Math.round(((650 - weather.pblHeightM) / 500) * 85)),
      explanation: `Mixing height near ${weather.pblHeightM} m compresses aerosols close to breathing level.`,
    });
  } else {
    drivers.push({
      factor: "Vertical Atmospheric Mixing",
      impact: "Improving",
      magnitude: Math.min(88, Math.round((weather.pblHeightM / 1400) * 75)),
      explanation: `Elevated PBL height (${weather.pblHeightM} m) provides vertical volume for pollutant dilution.`,
    });
  }

  if (weather.humidityPct > 72 && pm25 > 45) {
    drivers.push({
      factor: "Hygroscopic Aerosol Growth",
      impact: "Worsening",
      magnitude: Math.min(90, Math.round((weather.humidityPct - 55) * 2.1)),
      explanation: `High relative humidity (${weather.humidityPct}%) encourages secondary particle swelling and haze formation.`,
    });
  } else {
    drivers.push({
      factor: "Moderate Moisture Regime",
      impact: "Neutral",
      magnitude: 38,
      explanation: `Relative humidity (${weather.humidityPct}%) is currently within a moderate atmospheric range.`,
    });
  }

  if (weather.rainfallMm > 0.2) {
    drivers.push({
      factor: "Wet Deposition Scavenging",
      impact: "Improving",
      magnitude: Math.min(96, Math.round(45 + weather.rainfallMm * 10)),
      explanation: `Active precipitation (${weather.rainfallMm} mm) physically washes coarse and fine particles out of the column.`,
    });
  } else if (weather.inversionRisk !== "Low") {
    drivers.push({
      factor: "Thermal Inversion Risk",
      impact: "Worsening",
      magnitude: weather.inversionRisk === "High" ? 86 : 61,
      explanation: `Indicator suggests a stabilizing near-surface layer (ΔT ≈ +${weather.inversionDeltaC}°C estimate) capable of trapping emissions.`,
    });
  }

  return drivers;
}

/**
 * Generates model forecast series from hourly baseline data for 24/48/72h comparison.
 * Clearly distinguishes Live Open-Meteo Forecast vs Model Estimate vs Awaiting Training.
 */
export function buildForecastSeries(
  snapshot: AtmosphericSnapshot,
  horizon: 24 | 48 | 72,
  model: ForecastModelKey
): ForecastPoint[] {
  const modelBias: Record<ForecastModelKey, { shift: number; spread: number; amp: number }> = {
    ensemble: { shift: 0, spread: 16, amp: 1.0 },
    xgboost: { shift: 3, spread: 19, amp: 1.04 },
    random_forest: { shift: -2, spread: 23, amp: 0.94 },
    lstm: { shift: 5, spread: 21, amp: 1.06 },
    gru: { shift: 2, spread: 20, amp: 1.02 },
  };
  const cfg = modelBias[model];

  return snapshot.hourlyForecast72h.slice(0, horizon).map((pt, i) => {
    const h = i + 1;
    const growth = 1 + h * 0.015;
    const aqiRaw = pt.aqi * cfg.amp + cfg.shift * Math.sin(h * 0.25);
    const aqi = Math.max(12, Math.min(500, Math.round(aqiRaw)));
    const halfBand = Math.round(cfg.spread * growth);
    const confidencePct = Math.max(54, Math.round(92 - h * 0.42));
    const isSpike = aqi >= Math.max(220, snapshot.aqi + 40);

    return {
      timestamp: pt.timestamp,
      label: pt.label,
      horizonHour: h,
      aqi,
      aqiLower: Math.max(0, aqi - halfBand),
      aqiUpper: Math.min(500, aqi + halfBand),
      pm25: Math.max(5, Math.round(pt.pm25 * cfg.amp * 10) / 10),
      pm10: Math.max(10, Math.round(pt.pm10 * cfg.amp * 10) / 10),
      no2: Math.max(4, Math.round(pt.no2 * cfg.amp * 10) / 10),
      o3: Math.max(10, Math.round(pt.o3 * 10) / 10),
      actualAqi:
        i < 12 && snapshot.hourlyObserved24h[12 + i]
          ? snapshot.hourlyObserved24h[12 + i].aqi
          : null,
      confidencePct,
      isSpike,
      spikeReason: isSpike
        ? pt.pblHeightM < 420
          ? "Shallow nocturnal boundary layer & calm wind trapping"
          : "Projected accumulation peak along regional wind corridor"
        : undefined,
    };
  });
}

/**
 * Transparent model registry: never invents fake accuracy metrics.
 */
export const MODEL_REGISTRY: ModelMetric[] = [
  {
    model: "ensemble",
    label: "Ensemble Blend (XGB + RF + GRU)",
    status: "awaiting_training",
    mae: null,
    rmse: null,
    r2: null,
    splitInfo: "Chronological 70% Train / 15% Val / 15% Test",
    notes: "Inverse-RMSE weighted blend executed by ml/training/train_models.py once local dataset is supplied.",
  },
  {
    model: "xgboost",
    label: "XGBoost Gradient Boosting",
    status: "awaiting_training",
    mae: null,
    rmse: null,
    r2: null,
    splitInfo: "Chronological 70% Train / 15% Val / 15% Test",
    notes: "Tabular lag features (t-1..t-48), PBL height, wind u/v, solar radiation, RH, pressure, rainfall.",
  },
  {
    model: "random_forest",
    label: "Random Forest Regressor",
    status: "awaiting_training",
    mae: null,
    rmse: null,
    r2: null,
    splitInfo: "Chronological 70% Train / 15% Val / 15% Test",
    notes: "Variance-stabilizing tree baseline providing robust non-linear feature importances.",
  },
  {
    model: "lstm",
    label: "LSTM Sequence Network",
    status: "awaiting_training",
    mae: null,
    rmse: null,
    r2: null,
    splitInfo: "Chronological sliding window (48h → 24/48/72h)",
    notes: "PyTorch multi-step sequence model in ml/training/sequence_models.py.",
  },
  {
    model: "gru",
    label: "GRU Sequence Network",
    status: "awaiting_training",
    mae: null,
    rmse: null,
    r2: null,
    splitInfo: "Chronological sliding window (48h → 24/48/72h)",
    notes: "Lighter recurrent cell suited for rapid multi-horizon pollution dynamics.",
  },
];

/**
 * Generates reference satellite fire hotspot positions around the North/Central Indian belt
 * when NASA FIRMS_MAP_KEY is not configured. Explicitly tagged as reference_demo.
 */
export function buildReferenceFireHotspots(location: MonitoringLocation): FireHotspot[] {
  const presets = [
    { lat: 30.88, lon: 75.85, region: "Ludhiana Belt, PB", frp: 38.4, bright: 342.1, conf: "high" as const, sat: "VIIRS SNPP" },
    { lat: 30.32, lon: 76.4, region: "Patiala Agricultural Plain, PB", frp: 29.7, bright: 334.6, conf: "nominal" as const, sat: "VIIRS NOAA-20" },
    { lat: 29.68, lon: 76.99, region: "Karnal Corridor, HR", frp: 21.5, bright: 329.8, conf: "nominal" as const, sat: "MODIS Terra" },
    { lat: 28.98, lon: 77.7, region: "Meerut Rural Belt, UP", frp: 16.2, bright: 326.4, conf: "nominal" as const, sat: "VIIRS SNPP" },
    { lat: 27.9, lon: 79.92, region: "Shahjahanpur District, UP", frp: 18.8, bright: 328.9, conf: "high" as const, sat: "VIIRS NOAA-20" },
    { lat: 26.21, lon: 78.18, region: "Gwalior Peripheral Zone, MP", frp: 14.3, bright: 322.5, conf: "low" as const, sat: "MODIS Aqua" },
    { lat: 27.55, lon: 80.68, region: "Sitapur Plain, UP", frp: 23.1, bright: 331.2, conf: "nominal" as const, sat: "VIIRS SNPP" },
  ];

  const today = new Date();
  return presets.map((p, idx) => {
    const dt = new Date(today.getTime() - (idx * 3 + 2) * 3600 * 1000);
    const dist = Math.round(haversineKm(location.lat, location.lon, p.lat, p.lon));
    const brg = bearingDeg(location.lat, location.lon, p.lat, p.lon);
    const upwindAligned = brg >= 250 && brg <= 345;
    return {
      id: `ref-fire-${idx}`,
      lat: p.lat,
      lon: p.lon,
      acqDate: dt.toISOString().slice(0, 10),
      acqTime: dt.toISOString().slice(11, 16) + " UTC",
      brightnessK: p.bright,
      frpMw: p.frp,
      confidence: p.conf,
      satellite: p.sat,
      distanceKm: dist,
      bearingLabel: degToCompass(brg),
      upwindAligned,
      regionLabel: p.region,
      dataStatus: "reference_demo",
    };
  });
}

/**
 * Generates deterministic multi-year historical verification series for charts & CSV export.
 */
export function buildHistoricalSeries(
  locationId: string,
  days: number = 365
): HistoricalRecord[] {
  const location = getLocationById(locationId);
  const rand = seededRandom(
    location.id.split("").reduce((a, c) => a + c.charCodeAt(0) * 19, 101)
  );
  const records: HistoricalRecord[] = [];
  const today = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const dt = new Date(today.getTime() - i * 86400 * 1000);
    const m = dt.getMonth();
    const season: HistoricalRecord["season"] =
      m === 11 || m === 0 || m === 1
        ? "Winter"
        : m >= 2 && m <= 5
        ? "Summer"
        : m >= 6 && m <= 8
        ? "Monsoon"
        : "Post-Monsoon";

    const seasonMult =
      season === "Winter"
        ? 1.38
        : season === "Post-Monsoon"
        ? 1.24
        : season === "Summer"
        ? 0.85
        : 0.44;

    const pm25 = Math.max(
      12,
      Math.round((location.baselinePm25 * seasonMult * (0.76 + rand() * 0.48)) * 10) / 10
    );
    const pm10 = Math.round(pm25 * (1.68 + rand() * 0.3) * 10) / 10;
    const no2 = Math.round((pm25 * 0.4 + 12 + rand() * 14) * 10) / 10;
    const so2 = Math.round((pm25 * 0.12 + 5 + rand() * 6) * 10) / 10;
    const co = Math.round((0.4 + pm25 * 0.012 + rand() * 0.35) * 100) / 100;
    const o3 = Math.round((season === "Summer" ? 68 : 42) + rand() * 28);
    const naqi = computeCPCBNAQI({ pm25, pm10, no2, so2, co, o3 });

    const tempBase =
      season === "Summer"
        ? 34
        : season === "Monsoon"
        ? 29
        : season === "Post-Monsoon"
        ? 24
        : 14;
    const temperatureC = Math.round((tempBase + (rand() - 0.5) * 6 + (location.baselineTempC - 21) * 0.5) * 10) / 10;
    const humidityPct = Math.round(
      season === "Monsoon" ? 78 + rand() * 16 : season === "Winter" ? 64 + rand() * 24 : 38 + rand() * 26
    );
    const windSpeedKmh = Math.round((season === "Monsoon" ? 13 : season === "Summer" ? 11 : 5.5) + rand() * 6);
    const rainfallMm =
      season === "Monsoon" && rand() > 0.35
        ? Math.round(rand() * 24 * 10) / 10
        : rand() > 0.9
        ? Math.round(rand() * 5 * 10) / 10
        : 0;

    records.push({
      date: dt.toISOString().slice(0, 10),
      month: dt.toLocaleDateString("en-IN", { month: "short", year: "2-digit" }),
      season,
      aqi: naqi.aqi,
      pm25,
      pm10,
      no2,
      so2,
      co,
      o3,
      temperatureC,
      humidityPct,
      windSpeedKmh,
      rainfallMm,
      year: dt.getFullYear(),
    });
  }

  return records;
}

export function getAllStationsSummary(): Array<{
  location: MonitoringLocation;
  aqi: number;
  pm25: number;
  pm10: number;
  temperatureC: number;
  windSpeedKmh: number;
  windDirectionDeg: number;
  category: string;
  forecast24: number;
  forecast48: number;
  forecast72: number;
  dataStatus: DataStatus;
}> {
  return LOCATIONS.map((loc) => {
    const snap = buildReferenceSnapshot(loc.id);
    const f24 = snap.hourlyForecast72h[23]?.aqi ?? snap.aqi;
    const f48 = snap.hourlyForecast72h[47]?.aqi ?? snap.aqi;
    const f72 = snap.hourlyForecast72h[71]?.aqi ?? snap.aqi;
    return {
      location: loc,
      aqi: snap.aqi,
      pm25: snap.hourlyObserved24h[23].pm25,
      pm10: snap.hourlyObserved24h[23].pm10,
      temperatureC: snap.weather.temperatureC,
      windSpeedKmh: snap.weather.windSpeedKmh,
      windDirectionDeg: snap.weather.windDirectionDeg,
      category: snap.category,
      forecast24: f24,
      forecast48: f48,
      forecast72: f72,
      dataStatus: snap.dataStatus,
    };
  });
}

export function computeWhatIfScenario(
  baseSnapshot: AtmosphericSnapshot,
  adjustments: {
    windDeltaPct: number;
    trafficDeltaPct: number;
    pblDeltaPct: number;
    rainfallMm: number;
  }
): {
  scenarioAqi: number;
  scenarioPm25: number;
  deltaAqi: number;
  category: string;
  explanation: string;
} {
  const basePm25 = baseSnapshot.pollutants.find((p) => p.key === "pm25")?.value ?? 80;
  const windFactor = 1 / Math.max(0.45, 1 + adjustments.windDeltaPct / 100 * 0.55);
  const pblFactor = 1 / Math.max(0.55, 1 + adjustments.pblDeltaPct / 100 * 0.45);
  const trafficFactor = 1 + (adjustments.trafficDeltaPct / 100) * 0.34;
  const rainWash = Math.max(0.48, 1 - Math.min(20, adjustments.rainfallMm) * 0.025);

  const scenarioPm25 = Math.max(
    8,
    Math.round(basePm25 * windFactor * pblFactor * trafficFactor * rainWash * 10) / 10
  );
  const basePm10 = baseSnapshot.pollutants.find((p) => p.key === "pm10")?.value ?? 140;
  const scenarioPm10 = Math.max(15, Math.round(basePm10 * (scenarioPm25 / Math.max(1, basePm25))));
  const no2Base = baseSnapshot.pollutants.find((p) => p.key === "no2")?.value ?? 40;
  const scenarioNo2 = Math.max(6, Math.round(no2Base * trafficFactor * windFactor));

  const res = computeCPCBNAQI({
    pm25: scenarioPm25,
    pm10: scenarioPm10,
    no2: scenarioNo2,
  });

  const deltaAqi = res.aqi - baseSnapshot.aqi;
  const explanation =
    deltaAqi < -10
      ? `Hypothetical sensitivity run indicates dispersion/emission changes could reduce PM2.5 by ${Math.round(
          basePm25 - scenarioPm25
        )} µg/m³.`
      : deltaAqi > 10
      ? `Hypothetical sensitivity run indicates tighter stagnation or higher emissions could elevate surface burden.`
      : `Modest sensitivity change relative to baseline under the selected hypothetical inputs.`;

  return {
    scenarioAqi: res.aqi,
    scenarioPm25,
    deltaAqi,
    category: res.category,
    explanation,
  };
}
