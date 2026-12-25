"""
Data preprocessing, timestamp alignment, duplicate removal, and outlier flagging.
"""
import numpy as np
import pandas as pd


def clean_hourly_dataset(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out["timestamp"] = pd.to_datetime(out["timestamp"], utc=True, errors="coerce")
    out = out.dropna(subset=["timestamp"]).drop_duplicates(subset=["timestamp"])
    out = out.sort_values("timestamp").reset_index(drop=True)

    # Physical range checks for pollutant concentrations
    bounds = {
        "pm25": (0, 1200),
        "pm10": (0, 2000),
        "no2": (0, 1000),
        "so2": (0, 2200),
        "co": (0, 50),
        "o3": (0, 1000),
    }
    for col, (lo, hi) in bounds.items():
        if col in out.columns:
            out.loc[(out[col] < lo) | (out[col] > hi), col] = np.nan

    # Flag short missing gaps and interpolate up to 3 consecutive hours
    numeric_cols = out.select_dtypes(include=[np.number]).columns
    out[numeric_cols] = out[numeric_cols].interpolate(method="linear", limit=3)
    return out
