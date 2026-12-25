"""
Weather-Pollution statistical coupling & extensible WRF-Chem adapter interface.
Explicitly distinguishes correlation / ML indicators from fully coupled atmospheric chemistry models.
"""
from typing import Any, Dict, List
import math


def pearson_r(xs: List[float], ys: List[float]) -> float:
    n = min(len(xs), len(ys))
    if n < 3:
        return 0.0
    mx = sum(xs[:n]) / n
    my = sum(ys[:n]) / n
    num = sum((xs[i] - mx) * (ys[i] - my) for i in range(n))
    den_x = sum((xs[i] - mx) ** 2 for i in range(n))
    den_y = sum((ys[i] - my) ** 2 for i in range(n))
    denom = math.sqrt(den_x * den_y)
    return round(num / denom, 3) if denom > 0 else 0.0


def evaluate_inversion_risk(pbl_height_m: float, wind_speed_kmh: float) -> Dict[str, Any]:
    if pbl_height_m < 380 and wind_speed_kmh < 8:
        risk = "High"
    elif pbl_height_m < 650 or wind_speed_kmh < 10:
        risk = "Moderate"
    else:
        risk = "Low"
    return {
        "risk": risk,
        "pbl_height_m": pbl_height_m,
        "wind_speed_kmh": wind_speed_kmh,
        "methodology": "Heuristic PBL/wind stagnation indicator (connect ERA5 radiosonde levels for vertical dT/dz).",
        "is_coupled_chemistry_model": False,
    }


class CoupledChemistryAdapter:
    """
    Extension hook for integrating WRF-Chem, GEOS-Chem, or CMAQ NetCDF outputs.
    """
    def load_run(self, run_path: str) -> Dict[str, Any]:
        return {
            "status": "unavailable",
            "model": "WRF-Chem",
            "message": f"Coupled chemistry run '{run_path}' not mounted.",
        }
