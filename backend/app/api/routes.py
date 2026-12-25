from datetime import datetime, timezone
from fastapi import APIRouter, Query
from app.data_ingestion.providers import (
    LOCATIONS,
    fetch_firms_hotspots,
    fetch_open_meteo_coupled,
    find_location,
    summarize_source_matrix,
)
from app.health.advisory import build_health_advisory
from app.pollution.aqi import compute_cpcb_naqi
from app.weather.coupling import evaluate_inversion_risk

router = APIRouter(prefix="/api/v1")


@router.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "ATMOSIQ API",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@router.get("/locations")
def list_locations():
    return {"count": len(LOCATIONS), "locations": LOCATIONS}


@router.get("/sources/status")
def sources_status():
    return {"sources": summarize_source_matrix()}


@router.get("/air-quality/live")
async def get_live_air_quality(location: str = Query("lucknow")):
    loc = find_location(location)
    try:
        raw = await fetch_open_meteo_coupled(loc["lat"], loc["lon"])
        aq = raw["aq"]["hourly"]
        wx = raw["wx"]["hourly"]
        idx = 23
        pm25 = round(float(aq["pm2_5"][idx] or 0), 1)
        pm10 = round(float(aq["pm10"][idx] or 0), 1)
        no2 = round(float(aq["nitrogen_dioxide"][idx] or 0), 1)
        so2 = round(float(aq["sulphur_dioxide"][idx] or 0), 1)
        co = round(float((aq["carbon_monoxide"][idx] or 0) / 1000.0), 2)
        o3 = round(float(aq["ozone"][idx] or 0), 1)
        naqi = compute_cpcb_naqi({"pm25": pm25, "pm10": pm10, "no2": no2, "so2": so2, "co": co, "o3": o3})

        pbl = float(wx["boundary_layer_height"][idx] or 500)
        wind = float(wx["wind_speed_10m"][idx] or 0)

        return {
            "location": loc,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "data_status": "live",
            "source": "Open-Meteo Weather & CAMS Atmospheric Feed",
            "naqi": naqi,
            "pollutants": {"pm25": pm25, "pm10": pm10, "no2": no2, "so2": so2, "co": co, "o3": o3},
            "weather": {
                "temperature_c": wx["temperature_2m"][idx],
                "humidity_pct": wx["relative_humidity_2m"][idx],
                "wind_speed_kmh": wind,
                "wind_direction_deg": wx["wind_direction_10m"][idx],
                "pressure_hpa": wx["surface_pressure"][idx],
                "rainfall_mm": wx["precipitation"][idx],
                "pbl_height_m": pbl,
                "solar_radiation_wm2": wx["shortwave_radiation"][idx],
            },
            "inversion": evaluate_inversion_risk(pbl, wind),
        }
    except Exception as exc:
        return {
            "location": loc,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "data_status": "unavailable",
            "error": str(exc),
            "note": "Live upstream feed unreachable. No values fabricated.",
        }


@router.get("/sources/fires")
async def get_fires():
    return await fetch_firms_hotspots()


@router.get("/health-advisory")
def health_advisory(
    aqi: int = Query(..., ge=0, le=500),
    pm25: float = Query(..., ge=0),
    group: str = Query("general"),
):
    return build_health_advisory(aqi=aqi, pm25=pm25, group=group)
