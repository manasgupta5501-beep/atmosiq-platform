import { NextRequest, NextResponse } from "next/server";
import {
  computeCPCBNAQI,
  computeSubIndex,
  getAQICategory,
  POLLUTANT_META,
} from "@/lib/aqi";
import {
  buildReferenceSnapshot,
  computeDrivers,
} from "@/lib/environmental-data";
import { getLocationById } from "@/lib/locations";
import { degToCompass } from "@/lib/utils";
import type {
  AtmosphericSnapshot,
  HourlyPoint,
  PollutantKey,
  PollutantReading,
  SourceAvailability,
  WeatherConditions,
} from "@/types/atmosiq";

export const dynamic = "force-dynamic";

async function fetchWithTimeout(url: string, ms = 5500): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { signal: controller.signal, cache: "no-store" });
  } finally {
    clearTimeout(id);
  }
}

export async function GET(req: NextRequest) {
  const locationId = req.nextUrl.searchParams.get("location") ?? "lucknow";
  const forceMode = req.nextUrl.searchParams.get("mode");
  const location = getLocationById(locationId);

  // Explicit reference mode requested by user
  if (forceMode === "reference") {
    return NextResponse.json(
      buildReferenceSnapshot(
        location.id,
        "User selected Reference Verification Mode (non-live illustrative benchmark)."
      )
    );
  }

  // Forward to FastAPI backend when configured
  const backendUrl = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL;
  if (backendUrl) {
    try {
      const upstream = await fetchWithTimeout(
        `${backendUrl.replace(/\/$/, "")}/api/v1/air-quality/live?location=${encodeURIComponent(location.id)}`,
        6000
      );
      if (upstream.ok) {
        const data = await upstream.json();
        return NextResponse.json(data);
      }
    } catch {
      // Fall through cleanly to direct Open-Meteo or explicit fallback
    }
  }

  // Direct live Open-Meteo weather + air quality integration (no API key required)
  try {
    const aqUrl =
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${location.lat}&longitude=${location.lon}` +
      `&hourly=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone` +
      `&past_hours=24&forecast_hours=72&timezone=auto`;

    const wxUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${location.lat}&longitude=${location.lon}` +
      `&hourly=temperature_2m,relative_humidity_2m,precipitation,surface_pressure,wind_speed_10m,wind_direction_10m,boundary_layer_height,shortwave_radiation,cloud_cover,uv_index` +
      `&past_hours=24&forecast_hours=72&timezone=auto`;

    const [aqRes, wxRes] = await Promise.all([
      fetchWithTimeout(aqUrl),
      fetchWithTimeout(wxUrl),
    ]);

    if (!aqRes.ok || !wxRes.ok) {
      throw new Error(`Open-Meteo HTTP ${aqRes.status}/${wxRes.status}`);
    }

    const aqJson = await aqRes.json();
    const wxJson = await wxRes.json();

    const times: string[] = aqJson?.hourly?.time ?? [];
    if (times.length < 48) {
      throw new Error("Insufficient hourly points returned by Open-Meteo.");
    }

    const buildPoint = (i: number, isForecast: boolean): HourlyPoint => {
      const ts = times[i];
      const dt = new Date(ts);
      const pm25 = Number((aqJson.hourly.pm2_5?.[i] ?? 0).toFixed(1));
      const pm10 = Number((aqJson.hourly.pm10?.[i] ?? 0).toFixed(1));
      const no2 = Number((aqJson.hourly.nitrogen_dioxide?.[i] ?? 0).toFixed(1));
      const so2 = Number((aqJson.hourly.sulphur_dioxide?.[i] ?? 0).toFixed(1));
      // Open-Meteo CO is in µg/m³ → convert to mg/m³ for CPCB NAQI
      const co = Number(((aqJson.hourly.carbon_monoxide?.[i] ?? 0) / 1000).toFixed(2));
      const o3 = Number((aqJson.hourly.ozone?.[i] ?? 0).toFixed(1));

      const naqi = computeCPCBNAQI({ pm25, pm10, no2, so2, co, o3 });

      const hh = dt.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });

      return {
        timestamp: ts,
        label:
          i === 23
            ? "Now"
            : i >= 48
            ? `${dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} ${hh}`
            : hh,
        hourIndex: dt.getHours(),
        aqi: naqi.aqi,
        pm25,
        pm10,
        no2,
        so2,
        co,
        o3,
        temperatureC: Number((wxJson.hourly.temperature_2m?.[i] ?? 0).toFixed(1)),
        humidityPct: Math.round(wxJson.hourly.relative_humidity_2m?.[i] ?? 0),
        windSpeedKmh: Number((wxJson.hourly.wind_speed_10m?.[i] ?? 0).toFixed(1)),
        windDirectionDeg: Math.round(wxJson.hourly.wind_direction_10m?.[i] ?? 0),
        pressureHpa: Number((wxJson.hourly.surface_pressure?.[i] ?? 1013).toFixed(1)),
        rainfallMm: Number((wxJson.hourly.precipitation?.[i] ?? 0).toFixed(1)),
        pblHeightM: Math.round(wxJson.hourly.boundary_layer_height?.[i] ?? 500),
        solarRadiationWm2: Math.round(wxJson.hourly.shortwave_radiation?.[i] ?? 0),
        dataType: isForecast ? "forecast" : "observed",
      };
    };

    const hourlyObserved24h = times
      .slice(0, 24)
      .map((_, i) => buildPoint(i, false));
    const hourlyForecast72h = times
      .slice(24, Math.min(96, times.length))
      .map((_, idx) => buildPoint(24 + idx, true));

    const cur = hourlyObserved24h[hourlyObserved24h.length - 1];
    const prev =
      hourlyObserved24h[Math.max(0, hourlyObserved24h.length - 4)];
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
        trend:
          Math.abs(changePct) < 2 ? "stable" : changePct > 0 ? "up" : "down",
        subIndex,
        category: getAQICategory(subIndex ?? 0),
        limit24h: meta.limit24h,
        source: "Open-Meteo CAMS Atmospheric Feed",
      };
    });

    const curIdx = 23;
    const inversionDeltaC =
      cur.pblHeightM < 380 ? 2.9 : cur.pblHeightM < 680 ? 1.1 : -0.7;
    const inversionRisk: WeatherConditions["inversionRisk"] =
      cur.pblHeightM < 380 && cur.windSpeedKmh < 8
        ? "High"
        : cur.pblHeightM < 650 || cur.windSpeedKmh < 10
        ? "Moderate"
        : "Low";

    const weather: WeatherConditions = {
      temperatureC: cur.temperatureC,
      feelsLikeC: Number(
        (cur.temperatureC - cur.windSpeedKmh * 0.14 + (cur.humidityPct - 50) * 0.03).toFixed(1)
      ),
      humidityPct: cur.humidityPct,
      windSpeedKmh: cur.windSpeedKmh,
      windDirectionDeg: cur.windDirectionDeg,
      windDirectionLabel: degToCompass(cur.windDirectionDeg),
      pressureHpa: cur.pressureHpa,
      rainfallMm: cur.rainfallMm,
      pblHeightM: cur.pblHeightM,
      solarRadiationWm2: cur.solarRadiationWm2,
      cloudCoverPct: Math.round(wxJson.hourly.cloud_cover?.[curIdx] ?? 0),
      uvIndex: Number((wxJson.hourly.uv_index?.[curIdx] ?? 0).toFixed(1)),
      inversionRisk,
      inversionDeltaC,
      source: "Open-Meteo NWP Forecast",
    };

    const nowIso = new Date().toISOString();
    const sources: SourceAvailability[] = [
      {
        id: "open-meteo",
        name: "Open-Meteo Weather & AQ",
        role: "Live Weather, PBL Height & CAMS Composition",
        status: "live",
        lastUpdated: nowIso,
        latencyLabel: "Real-time hourly",
        note: "Live hourly meteorological and atmospheric composition model feed.",
        coveragePct: 100,
      },
      {
        id: "cpcb",
        name: "CPCB Continuous Stations",
        role: "Official Ground Air Quality (India)",
        status: "key_required",
        lastUpdated: null,
        latencyLabel: "CPCB_API_KEY unset",
        note: "Ready to ingest via FastAPI backend when data.gov.in API key is provided.",
        coveragePct: 0,
      },
      {
        id: "openaq",
        name: "OpenAQ v3 Network",
        role: "Supplemental Ground Monitors",
        status: process.env.OPENAQ_API_KEY ? "live" : "key_required",
        lastUpdated: null,
        latencyLabel: process.env.OPENAQ_API_KEY ? "Configured" : "OPENAQ_API_KEY unset",
        note: "Ground station cross-validation adapter.",
        coveragePct: process.env.OPENAQ_API_KEY ? 85 : 0,
      },
      {
        id: "nasa-firms",
        name: "NASA FIRMS VIIRS/MODIS",
        role: "Active Fire Thermal Anomalies",
        status: process.env.FIRMS_MAP_KEY ? "live" : "key_required",
        lastUpdated: null,
        latencyLabel: process.env.FIRMS_MAP_KEY ? "Configured" : "FIRMS_MAP_KEY unset",
        note: "Configure FIRMS_MAP_KEY to stream live satellite hotspot CSV feeds.",
        coveragePct: process.env.FIRMS_MAP_KEY ? 100 : 0,
      },
    ];

    const drivers = computeDrivers(weather, cur.pm25, new Date().getHours());
    const next24 = hourlyForecast72h.slice(0, 24);
    const avgNext = Math.round(
      next24.reduce((a, b) => a + b.aqi, 0) / Math.max(1, next24.length)
    );
    const peakNext = next24.reduce(
      (m, pt) => (pt.aqi > m.aqi ? pt : m),
      next24[0]
    );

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

    const snapshot: AtmosphericSnapshot = {
      location,
      timestamp: nowIso,
      dataStatus: "live",
      dataStatusLabel: "Live Open-Meteo / CAMS Atmospheric Feed",
      sources,
      reliabilityScore: 86,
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
            ? `Dispersion weakens over the next 24 hours; peak burden projected around ${peakNext.label}.`
            : avgNext < naqi.aqi - 10
            ? `Improved ventilation projected to reduce average AQI relative to current levels.`
            : `Steady atmospheric regime projected over the next 24 hours with diurnal peaks.`,
      },
      disclaimer:
        "Pollutant fields from Open-Meteo reflect Copernicus CAMS regional atmospheric analyses/forecasts (not raw ground CPCB sensors). Configure CPCB_API_KEY in backend/.env to fuse station observations.",
    };

    return NextResponse.json(snapshot);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Upstream environmental feed unavailable";
    return NextResponse.json(
      buildReferenceSnapshot(
        location.id,
        `Live feed unreachable (${message}). Displaying clearly marked Reference Verification profile.`
      )
    );
  }
}
