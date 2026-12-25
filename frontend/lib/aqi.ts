import type { AQICategoryName, PollutantKey } from "@/types/atmosiq";

/**
 * Official Indian CPCB National Air Quality Index (NAQI) Breakpoint Tables.
 * Units:
 *  - PM2.5, PM10, NO2, SO2, O3: µg/m³
 *  - CO: mg/m³ (convert from µg/m³ by dividing by 1000)
 * Averaging periods:
 *  - PM2.5, PM10, NO2, SO2: 24-hour
 *  - CO, O3: 8-hour
 */
type Breakpoint = { cLow: number; cHigh: number; iLow: number; iHigh: number };

export const CPCB_BREAKPOINTS: Record<PollutantKey, Breakpoint[]> = {
  pm25: [
    { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50 },
    { cLow: 31, cHigh: 60, iLow: 51, iHigh: 100 },
    { cLow: 61, cHigh: 90, iLow: 101, iHigh: 200 },
    { cLow: 91, cHigh: 120, iLow: 201, iHigh: 300 },
    { cLow: 121, cHigh: 250, iLow: 301, iHigh: 400 },
    { cLow: 251, cHigh: 500, iLow: 401, iHigh: 500 },
  ],
  pm10: [
    { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
    { cLow: 51, cHigh: 100, iLow: 51, iHigh: 100 },
    { cLow: 101, cHigh: 250, iLow: 101, iHigh: 200 },
    { cLow: 251, cHigh: 350, iLow: 201, iHigh: 300 },
    { cLow: 351, cHigh: 430, iLow: 301, iHigh: 400 },
    { cLow: 431, cHigh: 600, iLow: 401, iHigh: 500 },
  ],
  no2: [
    { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
    { cLow: 41, cHigh: 80, iLow: 51, iHigh: 100 },
    { cLow: 81, cHigh: 180, iLow: 101, iHigh: 200 },
    { cLow: 181, cHigh: 280, iLow: 201, iHigh: 300 },
    { cLow: 281, cHigh: 400, iLow: 301, iHigh: 400 },
    { cLow: 401, cHigh: 600, iLow: 401, iHigh: 500 },
  ],
  so2: [
    { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
    { cLow: 41, cHigh: 80, iLow: 51, iHigh: 100 },
    { cLow: 81, cHigh: 380, iLow: 101, iHigh: 200 },
    { cLow: 381, cHigh: 800, iLow: 201, iHigh: 300 },
    { cLow: 801, cHigh: 1600, iLow: 301, iHigh: 400 },
    { cLow: 1601, cHigh: 2200, iLow: 401, iHigh: 500 },
  ],
  co: [
    { cLow: 0, cHigh: 1.0, iLow: 0, iHigh: 50 },
    { cLow: 1.1, cHigh: 2.0, iLow: 51, iHigh: 100 },
    { cLow: 2.1, cHigh: 10.0, iLow: 101, iHigh: 200 },
    { cLow: 10.1, cHigh: 17.0, iLow: 201, iHigh: 300 },
    { cLow: 17.1, cHigh: 34.0, iLow: 301, iHigh: 400 },
    { cLow: 34.1, cHigh: 50.0, iLow: 401, iHigh: 500 },
  ],
  o3: [
    { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
    { cLow: 51, cHigh: 100, iLow: 51, iHigh: 100 },
    { cLow: 101, cHigh: 168, iLow: 101, iHigh: 200 },
    { cLow: 169, cHigh: 208, iLow: 201, iHigh: 300 },
    { cLow: 209, cHigh: 748, iLow: 301, iHigh: 400 },
    { cLow: 749, cHigh: 1000, iLow: 401, iHigh: 500 },
  ],
};

export function computeSubIndex(
  pollutant: PollutantKey,
  concentration: number | null | undefined
): number | null {
  if (concentration == null || Number.isNaN(concentration) || concentration < 0) {
    return null;
  }
  const table = CPCB_BREAKPOINTS[pollutant];
  const rounded = pollutant === "co" ? Math.round(concentration * 10) / 10 : Math.round(concentration);

  for (let idx = 0; idx < table.length; idx++) {
    const bp = table[idx];
    const nextMin = idx < table.length - 1 ? table[idx + 1].cLow : Infinity;
    if (rounded >= bp.cLow && rounded < nextMin) {
      const clamped = Math.min(rounded, bp.cHigh);
      const val =
        ((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (clamped - bp.cLow) +
        bp.iLow;
      return Math.round(Math.max(0, Math.min(500, val)));
    }
  }
  return 500;
}

export function computeCPCBNAQI(values: Partial<Record<PollutantKey, number | null>>): {
  aqi: number;
  category: AQICategoryName;
  dominantPollutant: PollutantKey;
  subIndices: Partial<Record<PollutantKey, number>>;
  isPartialIndex: boolean;
} {
  const subIndices: Partial<Record<PollutantKey, number>> = {};
  let maxVal = 0;
  let dominant: PollutantKey = "pm25";
  let count = 0;

  (Object.keys(CPCB_BREAKPOINTS) as PollutantKey[]).forEach((key) => {
    const sub = computeSubIndex(key, values[key]);
    if (sub !== null) {
      subIndices[key] = sub;
      count += 1;
      if (sub >= maxVal) {
        maxVal = sub;
        dominant = key;
      }
    }
  });

  const hasPM = subIndices.pm25 !== undefined || subIndices.pm10 !== undefined;
  const isPartialIndex = !(count >= 3 && hasPM);

  return {
    aqi: maxVal,
    category: getAQICategory(maxVal),
    dominantPollutant: dominant,
    subIndices,
    isPartialIndex,
  };
}

export function getAQICategory(aqi: number): AQICategoryName {
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Satisfactory";
  if (aqi <= 200) return "Moderate";
  if (aqi <= 300) return "Poor";
  if (aqi <= 400) return "Very Poor";
  return "Severe";
}

export interface AQIStatusStyle {
  name: AQICategoryName;
  color: string;
  bgTint: string;
  borderTint: string;
  textColor: string;
  range: string;
  shortGuidance: string;
}

/**
 * Standard environmental AQI health-status colors.
 * Strictly reserved for actual AQI indicators & health warnings.
 */
export const AQI_STYLES: Record<AQICategoryName, AQIStatusStyle> = {
  Good: {
    name: "Good",
    color: "#2E7D32",
    bgTint: "rgba(46, 125, 50, 0.11)",
    borderTint: "rgba(46, 125, 50, 0.30)",
    textColor: "#225D25",
    range: "0 – 50",
    shortGuidance: "Minimal impact. Air quality is suitable for all outdoor activities.",
  },
  Satisfactory: {
    name: "Satisfactory",
    color: "#7CB342",
    bgTint: "rgba(124, 179, 66, 0.13)",
    borderTint: "rgba(124, 179, 66, 0.36)",
    textColor: "#4B6F20",
    range: "51 – 100",
    shortGuidance: "Minor breathing discomfort possible for unusually sensitive people.",
  },
  Moderate: {
    name: "Moderate",
    color: "#C99A00",
    bgTint: "rgba(201, 154, 0, 0.13)",
    borderTint: "rgba(201, 154, 0, 0.38)",
    textColor: "#7F6100",
    range: "101 – 200",
    shortGuidance: "Discomfort for people with lung or heart conditions, children, and older adults.",
  },
  Poor: {
    name: "Poor",
    color: "#D86C1F",
    bgTint: "rgba(216, 108, 31, 0.13)",
    borderTint: "rgba(216, 108, 31, 0.38)",
    textColor: "#9A470E",
    range: "201 – 300",
    shortGuidance: "Breathing discomfort on prolonged exposure; limit strenuous outdoor exertion.",
  },
  "Very Poor": {
    name: "Very Poor",
    color: "#C62828",
    bgTint: "rgba(198, 40, 40, 0.12)",
    borderTint: "rgba(198, 40, 40, 0.35)",
    textColor: "#8E1B1B",
    range: "301 – 400",
    shortGuidance: "Respiratory illness risk on prolonged exposure. Prefer indoor air filtration.",
  },
  Severe: {
    name: "Severe",
    color: "#7A1216",
    bgTint: "rgba(122, 18, 22, 0.14)",
    borderTint: "rgba(122, 18, 22, 0.40)",
    textColor: "#5A0B0E",
    range: "401 – 500",
    shortGuidance: "Affects healthy individuals and seriously impacts those with existing conditions.",
  },
};

export function getAQIStyle(aqiOrCategory: number | AQICategoryName): AQIStatusStyle {
  const cat =
    typeof aqiOrCategory === "number"
      ? getAQICategory(aqiOrCategory)
      : aqiOrCategory;
  return AQI_STYLES[cat];
}

export const POLLUTANT_META: Record<
  PollutantKey,
  { label: string; formula: string; unit: string; limit24h: number; summary: string }
> = {
  pm25: {
    label: "Fine Particulate Matter",
    formula: "PM2.5",
    unit: "µg/m³",
    limit24h: 60,
    summary: "Particles ≤ 2.5 µm that penetrate deep into alveoli and bloodstream.",
  },
  pm10: {
    label: "Coarse Particulate Matter",
    formula: "PM10",
    unit: "µg/m³",
    limit24h: 100,
    summary: "Inhalable dust, road resuspension, and construction particles ≤ 10 µm.",
  },
  no2: {
    label: "Nitrogen Dioxide",
    formula: "NO₂",
    unit: "µg/m³",
    limit24h: 80,
    summary: "Combustion-linked gas primarily from vehicular and industrial sources.",
  },
  so2: {
    label: "Sulphur Dioxide",
    formula: "SO₂",
    unit: "µg/m³",
    limit24h: 80,
    summary: "Emitted from coal power plants, refineries, and sulphur-rich fuels.",
  },
  co: {
    label: "Carbon Monoxide",
    formula: "CO",
    unit: "mg/m³",
    limit24h: 2.0,
    summary: "Colourless gas from incomplete combustion in traffic and biomass burning.",
  },
  o3: {
    label: "Ground-Level Ozone",
    formula: "O₃",
    unit: "µg/m³",
    limit24h: 100,
    summary: "Secondary pollutant formed photochemically from NOₓ and VOCs in sunlight.",
  },
};
