export type DataStatus =
  | "live"
  | "reanalysis"
  | "forecast"
  | "ml_estimate"
  | "reference_demo"
  | "unavailable"
  | "key_required";

export type AQICategoryName =
  | "Good"
  | "Satisfactory"
  | "Moderate"
  | "Poor"
  | "Very Poor"
  | "Severe";

export type PollutantKey = "pm25" | "pm10" | "no2" | "so2" | "co" | "o3";

export type SensitivityGroup =
  | "general"
  | "children"
  | "seniors"
  | "asthma"
  | "respiratory"
  | "outdoor_workers";

export type ForecastModelKey =
  | "ensemble"
  | "xgboost"
  | "random_forest"
  | "lstm"
  | "gru";

export interface MonitoringLocation {
  id: string;
  name: string;
  city: string;
  state: string;
  country: string;
  lat: number;
  lon: number;
  stationCode: string;
  stationName: string;
  elevationM: number;
  region: string;
  baselinePm25: number;
  baselineTempC: number;
  description: string;
}

export interface PollutantReading {
  key: PollutantKey;
  label: string;
  formula: string;
  value: number;
  unit: string;
  previousValue: number;
  changePct: number;
  trend: "up" | "down" | "stable";
  subIndex: number | null;
  category: AQICategoryName;
  limit24h: number;
  source: string;
}

export interface WeatherConditions {
  temperatureC: number;
  feelsLikeC: number;
  humidityPct: number;
  windSpeedKmh: number;
  windDirectionDeg: number;
  windDirectionLabel: string;
  pressureHpa: number;
  rainfallMm: number;
  pblHeightM: number;
  solarRadiationWm2: number;
  cloudCoverPct: number;
  uvIndex: number;
  inversionRisk: "Low" | "Moderate" | "High";
  inversionDeltaC: number;
  source: string;
}

export interface SourceAvailability {
  id: string;
  name: string;
  role: string;
  status: DataStatus;
  lastUpdated: string | null;
  latencyLabel: string;
  note: string;
  coveragePct: number;
}

export interface HourlyPoint {
  timestamp: string;
  label: string;
  hourIndex: number;
  aqi: number;
  pm25: number;
  pm10: number;
  no2: number;
  so2: number;
  co: number;
  o3: number;
  temperatureC: number;
  humidityPct: number;
  windSpeedKmh: number;
  windDirectionDeg: number;
  pressureHpa: number;
  rainfallMm: number;
  pblHeightM: number;
  solarRadiationWm2: number;
  dataType: "observed" | "forecast" | "reference_demo";
}

export interface ForecastPoint {
  timestamp: string;
  label: string;
  horizonHour: number;
  aqi: number;
  aqiLower: number;
  aqiUpper: number;
  pm25: number;
  pm10: number;
  no2: number;
  o3: number;
  actualAqi?: number | null;
  confidencePct: number;
  isSpike: boolean;
  spikeReason?: string;
}

export interface ModelMetric {
  model: ForecastModelKey;
  label: string;
  status: "evaluated" | "awaiting_training" | "live_baseline";
  mae: number | null;
  rmse: number | null;
  r2: number | null;
  splitInfo: string;
  notes: string;
}

export interface FireHotspot {
  id: string;
  lat: number;
  lon: number;
  acqDate: string;
  acqTime: string;
  brightnessK: number;
  frpMw: number;
  confidence: "low" | "nominal" | "high";
  satellite: string;
  distanceKm: number;
  bearingLabel: string;
  upwindAligned: boolean;
  regionLabel: string;
  dataStatus: DataStatus;
}

export interface AtmosphericSnapshot {
  location: MonitoringLocation;
  timestamp: string;
  dataStatus: DataStatus;
  dataStatusLabel: string;
  sources: SourceAvailability[];
  reliabilityScore: number;
  intelligenceScore: number;
  aqi: number;
  category: AQICategoryName;
  dominantPollutant: string;
  methodology: string;
  isPartialIndex: boolean;
  pollutants: PollutantReading[];
  weather: WeatherConditions;
  hourlyObserved24h: HourlyPoint[];
  hourlyForecast72h: HourlyPoint[];
  drivers: {
    factor: string;
    impact: "Worsening" | "Improving" | "Neutral";
    magnitude: number;
    explanation: string;
  }[];
  tomorrowPreview: {
    avgAqi: number;
    peakAqi: number;
    peakWindow: string;
    deltaVsToday: number;
    summary: string;
  };
  disclaimer: string;
}

export interface HistoricalRecord {
  date: string;
  month: string;
  season: "Winter" | "Summer" | "Monsoon" | "Post-Monsoon";
  aqi: number;
  pm25: number;
  pm10: number;
  no2: number;
  so2: number;
  co: number;
  o3: number;
  temperatureC: number;
  humidityPct: number;
  windSpeedKmh: number;
  rainfallMm: number;
  year: number;
}
