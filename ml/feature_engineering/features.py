"""
Feature engineering for coupled weather–air quality forecasting.
"""
import numpy as np
import pandas as pd


def build_features(df: pd.DataFrame, target_col: str = "pm25") -> pd.DataFrame:
    out = df.copy().sort_values("timestamp").reset_index(drop=True)
    ts = pd.to_datetime(out["timestamp"], utc=True)

    # Cyclical calendar features
    out["hour_sin"] = np.sin(2 * np.pi * ts.dt.hour / 24)
    out["hour_cos"] = np.cos(2 * np.pi * ts.dt.hour / 24)
    out["dow_sin"] = np.sin(2 * np.pi * ts.dt.dayofweek / 7)
    out["dow_cos"] = np.cos(2 * np.pi * ts.dt.dayofweek / 7)
    out["month_sin"] = np.sin(2 * np.pi * ts.dt.month / 12)
    out["month_cos"] = np.cos(2 * np.pi * ts.dt.month / 12)

    # Wind vector decomposition
    if "wind_speed_kmh" in out.columns and "wind_direction_deg" in out.columns:
        rad = np.deg2rad(out["wind_direction_deg"])
        out["wind_u"] = -out["wind_speed_kmh"] * np.sin(rad)
        out["wind_v"] = -out["wind_speed_kmh"] * np.cos(rad)

    # Ventilation coefficient approximation (PBL * wind speed)
    if "pbl_height_m" in out.columns and "wind_speed_kmh" in out.columns:
        out["ventilation_index"] = out["pbl_height_m"] * (out["wind_speed_kmh"] / 3.6)

    # Lag and rolling stats (leakage-free: strictly past observations)
    for lag in (1, 2, 3, 6, 12, 24, 48):
        out[f"{target_col}_lag_{lag}"] = out[target_col].shift(lag)

    for window in (6, 24):
        out[f"{target_col}_roll_mean_{window}"] = out[target_col].shift(1).rolling(window).mean()
        out[f"{target_col}_roll_std_{window}"] = out[target_col].shift(1).rolling(window).std()

    return out
