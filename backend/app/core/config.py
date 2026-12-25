from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "ATMOSIQ Environmental Intelligence API"
    app_version: str = "1.0.0"
    environment: str = "development"
    database_url: str = "sqlite:///./atmosiq_local.db"

    cpcb_api_key: str = ""
    openaq_api_key: str = ""
    firms_map_key: str = ""
    cds_api_url: str = "https://cds.climate.copernicus.eu/api"
    cds_api_key: str = ""
    imd_api_key: str = ""

    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
