from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Float, Integer, String, create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

from app.core.config import settings

Base = declarative_base()

connect_args = {"check_same_thread": False} if settings.database_url.startswith("sqlite") else {}
engine = create_engine(settings.database_url, connect_args=connect_args, future=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class StationRecord(Base):
    """Monitoring station metadata (PostGIS Geometry column added in PG migrations)."""
    __tablename__ = "monitoring_stations"

    id = Column(String(64), primary_key=True, index=True)
    name = Column(String(160), nullable=False)
    city = Column(String(100), nullable=False, index=True)
    state = Column(String(100), nullable=False)
    country = Column(String(80), nullable=False, default="India")
    station_code = Column(String(64), unique=True, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    elevation_m = Column(Float, nullable=True)


class AirQualityObservation(Base):
    """Normalized hourly pollutant & weather fused observation."""
    __tablename__ = "air_quality_observations"

    id = Column(Integer, primary_key=True, autoincrement=True)
    station_id = Column(String(64), index=True, nullable=False)
    observed_at = Column(DateTime(timezone=True), index=True, nullable=False)
    source = Column(String(64), nullable=False)
    data_status = Column(String(32), nullable=False, default="live")

    pm25 = Column(Float, nullable=True)
    pm10 = Column(Float, nullable=True)
    no2 = Column(Float, nullable=True)
    so2 = Column(Float, nullable=True)
    co_mg_m3 = Column(Float, nullable=True)
    o3 = Column(Float, nullable=True)

    aqi_cpcb = Column(Integer, nullable=True)
    aqi_category = Column(String(32), nullable=True)
    dominant_pollutant = Column(String(16), nullable=True)

    temperature_c = Column(Float, nullable=True)
    humidity_pct = Column(Float, nullable=True)
    wind_speed_kmh = Column(Float, nullable=True)
    wind_direction_deg = Column(Float, nullable=True)
    pressure_hpa = Column(Float, nullable=True)
    rainfall_mm = Column(Float, nullable=True)
    pbl_height_m = Column(Float, nullable=True)
    solar_radiation_wm2 = Column(Float, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


def init_db() -> None:
    Base.metadata.create_all(bind=engine)
