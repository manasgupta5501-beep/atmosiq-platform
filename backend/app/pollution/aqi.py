"""
Official Indian CPCB National Air Quality Index (NAQI) breakpoint engine.
Units:
  - PM2.5, PM10, NO2, SO2, O3: µg/m³
  - CO: mg/m³
"""
from typing import Dict, Optional, Tuple

CPCB_BREAKPOINTS: Dict[str, list[Tuple[float, float, int, int]]] = {
    "pm25": [
        (0, 30, 0, 50),
        (31, 60, 51, 100),
        (61, 90, 101, 200),
        (91, 120, 201, 300),
        (121, 250, 301, 400),
        (251, 500, 401, 500),
    ],
    "pm10": [
        (0, 50, 0, 50),
        (51, 100, 51, 100),
        (101, 250, 101, 200),
        (251, 350, 201, 300),
        (351, 430, 301, 400),
        (431, 600, 401, 500),
    ],
    "no2": [
        (0, 40, 0, 50),
        (41, 80, 51, 100),
        (81, 180, 101, 200),
        (181, 280, 201, 300),
        (281, 400, 301, 400),
        (401, 600, 401, 500),
    ],
    "so2": [
        (0, 40, 0, 50),
        (41, 80, 51, 100),
        (81, 380, 101, 200),
        (381, 800, 201, 300),
        (801, 1600, 301, 400),
        (1601, 2200, 401, 500),
    ],
    "co": [
        (0.0, 1.0, 0, 50),
        (1.1, 2.0, 51, 100),
        (2.1, 10.0, 101, 200),
        (10.1, 17.0, 201, 300),
        (17.1, 34.0, 301, 400),
        (34.1, 50.0, 401, 500),
    ],
    "o3": [
        (0, 50, 0, 50),
        (51, 100, 51, 100),
        (101, 168, 101, 200),
        (169, 208, 201, 300),
        (209, 748, 301, 400),
        (749, 1000, 401, 500),
    ],
}


def get_category(aqi: int) -> str:
    if aqi <= 50:
        return "Good"
    if aqi <= 100:
        return "Satisfactory"
    if aqi <= 200:
        return "Moderate"
    if aqi <= 300:
        return "Poor"
    if aqi <= 400:
        return "Very Poor"
    return "Severe"


def compute_sub_index(pollutant: str, concentration: Optional[float]) -> Optional[int]:
    if concentration is None or concentration < 0:
        return None
    table = CPCB_BREAKPOINTS.get(pollutant)
    if not table:
        return None
    val = round(concentration, 1) if pollutant == "co" else round(concentration)
    for idx, (c_low, c_high, i_low, i_high) in enumerate(table):
        next_min = table[idx + 1][0] if idx < len(table) - 1 else float("inf")
        if c_low <= val < next_min:
            clamped = min(val, c_high)
            sub = ((i_high - i_low) / (c_high - c_low)) * (clamped - c_low) + i_low
            return int(round(max(0, min(500, sub))))
    return 500


def compute_cpcb_naqi(pollutants: Dict[str, Optional[float]]) -> Dict:
    sub_indices: Dict[str, int] = {}
    for key in CPCB_BREAKPOINTS:
        sub = compute_sub_index(key, pollutants.get(key))
        if sub is not None:
            sub_indices[key] = sub

    if not sub_indices:
        return {
            "aqi": None,
            "category": "Unavailable",
            "dominant_pollutant": None,
            "sub_indices": {},
            "is_partial_index": True,
        }

    dominant = max(sub_indices, key=lambda k: sub_indices[k])
    aqi = sub_indices[dominant]
    has_pm = "pm25" in sub_indices or "pm10" in sub_indices
    is_partial = not (len(sub_indices) >= 3 and has_pm)
    return {
        "aqi": aqi,
        "category": get_category(aqi),
        "dominant_pollutant": dominant,
        "sub_indices": sub_indices,
        "is_partial_index": is_partial,
    }
