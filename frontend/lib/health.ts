import { getAQICategory } from "@/lib/aqi";
import type { HourlyPoint, SensitivityGroup } from "@/types/atmosiq";

export interface SensitivityProfile {
  id: SensitivityGroup;
  label: string;
  description: string;
  multiplier: number;
  breathingRateLMin: number;
}

export const SENSITIVITY_PROFILES: SensitivityProfile[] = [
  {
    id: "general",
    label: "General Users",
    description: "Healthy adults with no known respiratory or cardiovascular sensitivities.",
    multiplier: 1.0,
    breathingRateLMin: 12,
  },
  {
    id: "children",
    label: "Children",
    description: "Developing lungs with higher minute ventilation per unit body weight.",
    multiplier: 1.35,
    breathingRateLMin: 15,
  },
  {
    id: "seniors",
    label: "Senior Citizens",
    description: "Older adults with elevated sensitivity to fine particulate exposure.",
    multiplier: 1.35,
    breathingRateLMin: 11,
  },
  {
    id: "asthma",
    label: "Asthma-Sensitive",
    description: "Higher airway reactivity to PM2.5, NO₂, and ground-level ozone spikes.",
    multiplier: 1.55,
    breathingRateLMin: 12,
  },
  {
    id: "respiratory",
    label: "Respiratory-Sensitive",
    description: "Individuals with COPD, chronic bronchitis, or cardiorespiratory history.",
    multiplier: 1.6,
    breathingRateLMin: 11,
  },
  {
    id: "outdoor_workers",
    label: "Outdoor Workers",
    description: "Extended multi-hour outdoor shifts and higher physical exertion.",
    multiplier: 1.45,
    breathingRateLMin: 24,
  },
];

export interface ActivityAdvice {
  activity: string;
  status: "Recommended" | "Modify" | "Avoid";
  note: string;
}

export interface HealthAdvisoryResult {
  effectiveRiskScore: number;
  riskTier: "Low" | "Guarded" | "Elevated" | "High" | "Severe";
  headline: string;
  precautions: string[];
  activities: ActivityAdvice[];
  betterWindow: {
    startLabel: string;
    endLabel: string;
    avgAqi: number;
    avgPm25: number;
    deltaVsWorst: number;
    explanation: string;
  } | null;
  notifications: {
    severity: "info" | "warning" | "alert";
    title: string;
    detail: string;
  }[];
}

export function generateHealthAdvisory(
  currentAqi: number,
  pm25: number,
  pm10: number,
  hourlyForecast: HourlyPoint[],
  profileId: SensitivityGroup
): HealthAdvisoryResult {
  const profile =
    SENSITIVITY_PROFILES.find((p) => p.id === profileId) ?? SENSITIVITY_PROFILES[0];
  const effectiveAqi = Math.round(currentAqi * profile.multiplier);
  const category = getAQICategory(currentAqi);

  let riskTier: HealthAdvisoryResult["riskTier"] = "Low";
  if (effectiveAqi > 380) riskTier = "Severe";
  else if (effectiveAqi > 260) riskTier = "High";
  else if (effectiveAqi > 170) riskTier = "Elevated";
  else if (effectiveAqi > 95) riskTier = "Guarded";

  const headline =
    riskTier === "Low"
      ? `Conditions are broadly comfortable for ${profile.label.toLowerCase()}.`
      : riskTier === "Guarded"
      ? `Moderate atmospheric loading — pace extended outdoor sessions.`
      : riskTier === "Elevated"
      ? `Elevated particulate risk for ${profile.label.toLowerCase()}; prefer shorter windows.`
      : riskTier === "High"
      ? `Poor air quality detected — reduce outdoor exposure and use filtration indoors.`
      : `Severe particulate burden — minimize all non-essential outdoor activity.`;

  const precautions: string[] = [];
  if (currentAqi <= 50) {
    precautions.push("Open windows during mid-morning to naturally ventilate indoor spaces.");
    precautions.push("Standard outdoor routines are generally suitable under current readings.");
  } else if (currentAqi <= 100) {
    precautions.push("Sensitive individuals should monitor for mild throat or eye irritation.");
    precautions.push("Schedule higher-intensity workouts away from busy traffic corridors.");
  } else if (currentAqi <= 200) {
    precautions.push("Shorten vigorous outdoor exertion during morning and late-evening peaks.");
    precautions.push("Keep indoor windows closed during inversion-prone early hours.");
    precautions.push("Consider a well-fitted N95/FFP2 respirator along congested roadways.");
  } else if (currentAqi <= 300) {
    precautions.push("Wear a well-fitted N95/FFP2 mask when stepping outdoors for extended periods.");
    precautions.push("Run HEPA air filtration inside bedrooms and primary living spaces.");
    precautions.push("Shift strenuous exercise indoors and stay hydrated.");
  } else {
    precautions.push("Avoid outdoor exercise and non-essential travel until dispersion improves.");
    precautions.push("Maintain sealed indoor rooms with continuous HEPA filtration if available.");
    precautions.push("Seek medical advice promptly if experiencing persistent shortness of breath or wheezing.");
  }

  if (profileId === "asthma" || profileId === "respiratory") {
    precautions.push("Keep prescribed quick-relief inhalers accessible and follow your clinician's action plan.");
  } else if (profileId === "outdoor_workers") {
    precautions.push("Rotate heavy tasks to afternoon dispersion windows and take indoor breaks where feasible.");
  } else if (profileId === "children") {
    precautions.push("Prefer indoor play spaces during morning school drop-off and evening commute peaks.");
  }

  const activities: ActivityAdvice[] = [
    {
      activity: "Running",
      status: effectiveAqi <= 120 ? "Recommended" : effectiveAqi <= 210 ? "Modify" : "Avoid",
      note:
        effectiveAqi <= 120
          ? "Safe along parks and low-traffic paths."
          : effectiveAqi <= 210
          ? "Reduce duration and keep intensity conversational."
          : "Move cardio sessions indoors until PM2.5 declines.",
    },
    {
      activity: "Cycling",
      status: effectiveAqi <= 130 ? "Recommended" : effectiveAqi <= 220 ? "Modify" : "Avoid",
      note:
        effectiveAqi <= 130
          ? "Good dispersion conditions for commuting."
          : effectiveAqi <= 220
          ? "Avoid arterial roads; consider a fitted N95 mask."
          : "High inhalation volume increases exposure risk.",
    },
    {
      activity: "Walking",
      status: effectiveAqi <= 170 ? "Recommended" : effectiveAqi <= 290 ? "Modify" : "Avoid",
      note:
        effectiveAqi <= 170
          ? "Light walking remains suitable during cleaner hours."
          : effectiveAqi <= 290
          ? "Keep walks under 20–30 minutes during peak dispersion."
          : "Limit to essential short errands with protection.",
    },
    {
      activity: "Outdoor Sports",
      status: effectiveAqi <= 115 ? "Recommended" : effectiveAqi <= 200 ? "Modify" : "Avoid",
      note:
        effectiveAqi <= 115
          ? "Regular outdoor matches and drills are suitable."
          : effectiveAqi <= 200
          ? "Add frequent water breaks and watch sensitive players."
          : "Postpone prolonged high-exertion outdoor events.",
    },
    {
      activity: "Indoor Exercise",
      status: "Recommended",
      note:
        currentAqi > 150
          ? "Preferred choice today — keep windows closed and filter indoor air."
          : "Balanced alternative anytime for controlled air quality.",
    },
  ];

  // Better Outdoor Window: find cleanest 3-hour rolling window in next 24h
  let betterWindow: HealthAdvisoryResult["betterWindow"] = null;
  const next24 = hourlyForecast.slice(0, 24);
  if (next24.length >= 3) {
    let bestAvg = Infinity;
    let bestStart = 0;
    let worstAvg = 0;
    for (let i = 0; i <= next24.length - 3; i++) {
      const avg = (next24[i].aqi + next24[i + 1].aqi + next24[i + 2].aqi) / 3;
      if (avg < bestAvg) {
        bestAvg = avg;
        bestStart = i;
      }
      if (avg > worstAvg) {
        worstAvg = avg;
      }
    }
    const pmAvg =
      (next24[bestStart].pm25 +
        next24[bestStart + 1].pm25 +
        next24[bestStart + 2].pm25) /
      3;
    betterWindow = {
      startLabel: next24[bestStart].label,
      endLabel: next24[bestStart + 2].label,
      avgAqi: Math.round(bestAvg),
      avgPm25: Math.round(pmAvg),
      deltaVsWorst: Math.round(worstAvg - bestAvg),
      explanation: `Comparatively cleaner 3-hour window driven by stronger daytime mixing and wind dispersion compared to the worst forecast window.`,
    };
  }

  // Smart Notifications
  const notifications: HealthAdvisoryResult["notifications"] = [];
  if (pm25 > 90) {
    notifications.push({
      severity: "alert",
      title: `Elevated PM2.5 (${pm25.toFixed(0)} µg/m³)`,
      detail: `Exceeds the CPCB 24-hour standard of 60 µg/m³. Prioritize indoor air protection.`,
    });
  }
  if (pm10 > 180) {
    notifications.push({
      severity: "warning",
      title: `High Coarse Dust (PM10 ${pm10.toFixed(0)} µg/m³)`,
      detail: `Dust and resuspended particulates are elevated alongside fine aerosols.`,
    });
  }
  const peakNext24 = next24.reduce<HourlyPoint | null>(
    (max, pt) => (!max || pt.aqi > max.aqi ? pt : max),
    null
  );
  if (peakNext24 && peakNext24.aqi - currentAqi >= 25) {
    notifications.push({
      severity: "warning",
      title: "Predicted Pollution Increase",
      detail: `Forecast suggests AQI may climb toward ${peakNext24.aqi} around ${peakNext24.label}.`,
    });
  }
  if (notifications.length === 0) {
    notifications.push({
      severity: "info",
      title: `Current Status: ${category}`,
      detail: `No abrupt multi-hour deterioration detected in the near-term forecast horizon.`,
    });
  }

  return {
    effectiveRiskScore: Math.min(500, effectiveAqi),
    riskTier,
    headline,
    precautions,
    activities,
    betterWindow,
    notifications,
  };
}

/**
 * Simple illustrative exposure estimator based on concentration × duration × assumed ventilation rate.
 * Clearly NOT a medical diagnosis.
 */
export function estimateOutdoorExposure(
  pm25UgM3: number,
  durationMinutes: number,
  activityLevel: "rest" | "walking" | "moderate" | "vigorous"
): {
  inhaledDoseUg: number;
  whoRatio: number;
  equivalentCigaretteRef: number;
  ventilationLMin: number;
  note: string;
} {
  const rateMap = { rest: 8, walking: 15, moderate: 28, vigorous: 45 };
  const ventilationLMin = rateMap[activityLevel];
  const volumeM3 = (ventilationLMin * durationMinutes) / 1000;
  const inhaledDoseUg = Number((pm25UgM3 * volumeM3).toFixed(1));
  const whoRatio = Number((pm25UgM3 / 15).toFixed(1)); // WHO 24h guideline 15 µg/m³
  // Berkeley Earth widely cited rough equivalence: 22 µg/m³ over 24h ≈ 1 cigarette
  const equivalentCigaretteRef = Number(
    ((pm25UgM3 / 22) * (durationMinutes / 1440)).toFixed(2)
  );

  return {
    inhaledDoseUg,
    whoRatio,
    equivalentCigaretteRef,
    ventilationLMin,
    note: "Illustrative outdoor dose estimate (concentration × breathing volume). Not a medical diagnosis or clinical risk assessment.",
  };
}
