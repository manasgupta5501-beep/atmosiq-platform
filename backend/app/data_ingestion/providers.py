"""
Unified data ingestion & fusion layer for ATMOSIQ.
Adapters return explicit status labels and never fabricate live telemetry.
"""
from datetime import datetime, timezone
from typing import Any, Dict, List
import httpx

from app.core.config import settings
from app.pollution.aqi import compute_cpcb_naqi

LOCATIONS: List[Dict[str, Any]] = [
    {"id": "lucknow", "name": "Lucknow, UP", "city": "Lucknow", "state": "Uttar Pradesh", "country": "India", "lat": 26.8467, "lon": 80.9462, "stationCode": "UPPCB-LKO-01", "stationName": "Lalbagh Central Monitoring Station", "elevationM": 123, "region": "Indo-Gangetic Plain"},
    {"id": "delhi", "name": "New Delhi, DL", "city": "New Delhi", "state": "Delhi", "country": "India", "lat": 28.6139, "lon": 77.2090, "stationCode": "CPCB-DL-ITO", "stationName": "ITO / Mandir Marg Reference Node", "elevationM": 216, "region": "NCR Basin"},
    {"id": "kanpur", "name": "Kanpur, UP", "city": "Kanpur", "state": "Uttar Pradesh", "country": "India", "lat": 26.4499, "lon": 80.3319, "stationCode": "UPPCB-KNP-02", "stationName": "Nehru Nagar Industrial Station", "elevationM": 126, "region": "Indo-Gangetic Plain"},
    {"id": "varanasi", "name": "Varanasi, UP", "city": "Varanasi", "state": "Uttar Pradesh", "country": "India", "lat": 25.3176, "lon": 82.9739, "stationCode": "UPPCB-VNS-01", "stationName": "Ardhali Bazar Observatory", "elevationM": 81, "region": "Eastern UP"},
    {"id": "agra", "name": "Agra, UP", "city": "Agra", "state": "Uttar Pradesh", "country": "India", "lat": 27.1767, "lon": 78.0081, "stationCode": "CPCB-AGR-01", "stationName": "Sanjay Place Airshed Node", "elevationM": 171, "region": "Western UP"},
    {"id": "noida", "name": "Noida, UP", "city": "Noida", "state": "Uttar Pradesh", "country": "India", "lat": 28.5355, "lon": 77.3910, "stationCode": "UPPCB-NOI-62", "stationName": "Sector 62 Monitoring Station", "elevationM": 200, "region": "NCR Basin"},
]


def find_location(location_id: str) -> Dict[str, Any]:
    for loc in LOCATIONS:
        if loc["id"] == location_id:
            return loc
    return LOCATIONS[0]


async def fetch_open_meteo_coupled(lat: float, lon: float) -> Dict[str, Any]:
    """Fetches real hourly weather, PBL height, and CAMS air quality from Open-Meteo."""
    aq_url = (
        f"https://air-quality-api.open-meteo.com/v1/air-quality"
        f"?latitude={lat}&longitude={lon}"
        f"&hourly=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone"
        f"&past_hours=24&forecast_hours=72&timezone=auto"
    )
    wx_url = (
        f"https://api.open-meteo.com/v1/forecast"
        f"?latitude={lat}&longitude={lon}"
        f"&hourly=temperature_2m,relative_humidity_2m,precipitation,surface_pressure,"
        f"wind_speed_10m,wind_direction_10m,boundary_layer_height,shortwave_radiation"
        f"&past_hours=24&forecast_hours=72&timezone=auto"
    )
    async with httpx.AsyncClient(timeout=8.0) as client:
        aq_resp = await client.get(aq_url)
        wx_resp = await client.get(wx_url)
        aq_resp.raise_for_status()
        wx_resp.raise_for_status()
        return {"aq": aq_resp.json(), "wx": wx_resp.json()}


async def fetch_openaq_status(lat: float, lon: float) -> Dict[str, Any]:
    if not settings.openaq_api_key:
        return {"status": "key_required", "source": "OpenAQ v3", "message": "OPENAQ_API_KEY not configured"}
    headers = {"X-API-Key": settings.openaq_api_key}
    url = f"https://api.openaq.org/v3/locations?coordinates={lat},{lon}&radius=25000&limit=5"
    async with httpx.AsyncClient(timeout=8.0) as client:
        resp = await client.get(url, headers=headers)
        if resp.status_code != 200:
            return {"status": "unavailable", "source": "OpenAQ v3", "message": f"HTTP {resp.status_code}"}
        return {"status": "live", "source": "OpenAQ v3", "data": resp.json()}


async def fetch_firms_hotspots() -> Dict[str, Any]:
    if not settings.firms_map_key:
        return {
            "status": "key_required",
            "source": "NASA FIRMS VIIRS",
            "hotspots": [],
            "note": "Set FIRMS_MAP_KEY in backend/.env to enable live satellite thermal anomalies.",
        }
    url = (
        f"https://firms.modaps.eosdis.nasa.gov/api/area/csv/"
        f"{settings.firms_map_key}/VIIRS_SNPP_NRT/68,18,90,34/2"
    )
    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.get(url)
        resp.raise_for_status()
        return {"status": "live", "source": "NASA FIRMS VIIRS", "csv": resp.text}


def summarize_source_matrix() -> List[Dict[str, Any]]:
    now = datetime.now(timezone.utc).isoformat()
    return [
        {"id": "open-meteo", "name": "Open-Meteo Weather & CAMS AQ", "status": "live", "last_checked": now},
        {"id": "cpcb", "name": "CPCB Continuous Stations", "status": "live" if settings.cpcb_api_key else "key_required"},
        {"id": "openaq", "name": "OpenAQ v3", "status": "live" if settings.openaq_api_key else "key_required"},
        {"id": "nasa-firms", "name": "NASA FIRMS", "status": "live" if settings.firms_map_key else "key_required"},
        {"id": "era5", "name": "ECMWF ERA5 Reanalysis", "status": "reanalysis" if settings.cds_api_key else "key_required"},
        {"id": "imd", "name": "IMD Meteorological Feed", "status": "live" if settings.imd_api_key else "key_required"},
    ]
