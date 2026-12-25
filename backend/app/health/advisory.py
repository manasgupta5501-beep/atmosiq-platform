from typing import Dict, List

SENSITIVITY_MULTIPLIERS: Dict[str, float] = {
    "general": 1.0,
    "children": 1.35,
    "seniors": 1.35,
    "asthma": 1.55,
    "respiratory": 1.6,
    "outdoor_workers": 1.45,
}


def build_health_advisory(aqi: int, pm25: float, group: str = "general") -> Dict:
    mult = SENSITIVITY_MULTIPLIERS.get(group, 1.0)
    eff = round(aqi * mult)
    precautions: List[str] = []
    if aqi <= 50:
        tier = "Low"
        precautions.append("Conditions are suitable for routine outdoor activities.")
    elif aqi <= 100:
        tier = "Guarded"
        precautions.append("Sensitive groups should monitor mild respiratory irritation.")
    elif aqi <= 200:
        tier = "Elevated"
        precautions.append("Limit vigorous outdoor exertion during peak morning and evening hours.")
        precautions.append("Consider a fitted N95/FFP2 respirator along heavy traffic corridors.")
    elif aqi <= 300:
        tier = "High"
        precautions.append("Wear an N95/FFP2 mask outdoors and run HEPA filtration indoors.")
        precautions.append("Shift intense workouts indoors.")
    else:
        tier = "Severe"
        precautions.append("Avoid non-essential outdoor exposure and maintain sealed filtered indoor air.")

    return {
        "aqi": aqi,
        "pm25": pm25,
        "group": group,
        "effective_score": min(500, eff),
        "risk_tier": tier,
        "precautions": precautions,
        "medical_disclaimer": "Informational public-health guidance only; not a medical diagnosis.",
    }
