"""
Chronological training & evaluation pipeline for Random Forest, XGBoost, and Ensemble.
Never uses random shuffling; splits strictly chronologically (70/15/15).
Run:
    python ml/training/train_models.py --input ml/datasets/station_hourly.csv --horizon 24
"""
import argparse
import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from xgboost import XGBRegressor

from ml.feature_engineering.features import build_features
from ml.preprocessing.clean import clean_hourly_dataset


def evaluate(y_true, y_pred):
    return {
        "mae": round(float(mean_absolute_error(y_true, y_pred)), 3),
        "rmse": round(float(np.sqrt(mean_squared_error(y_true, y_pred))), 3),
        "r2": round(float(r2_score(y_true, y_pred)), 4),
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True, help="CSV with timestamp, pm25, weather columns")
    parser.add_argument("--horizon", type=int, default=24, choices=[24, 48, 72])
    parser.add_argument("--target", default="pm25")
    args = parser.parse_args()

    raw = pd.read_csv(args.input)
    clean = clean_hourly_dataset(raw)
    feat = build_features(clean, target_col=args.target)
    feat["y"] = feat[args.target].shift(-args.horizon)
    feat = feat.dropna().reset_index(drop=True)

    drop_cols = {"timestamp", "y"}
    feature_cols = [c for c in feat.columns if c not in drop_cols]

    n = len(feat)
    tr_end = int(n * 0.70)
    va_end = int(n * 0.85)

    X_tr, y_tr = feat.iloc[:tr_end][feature_cols], feat.iloc[:tr_end]["y"]
    X_va, y_va = feat.iloc[tr_end:va_end][feature_cols], feat.iloc[tr_end:va_end]["y"]
    X_te, y_te = feat.iloc[va_end:][feature_cols], feat.iloc[va_end:]["y"]

    rf = RandomForestRegressor(n_estimators=200, max_depth=14, random_state=42, n_jobs=-1)
    rf.fit(X_tr, y_tr)
    rf_pred_val = rf.predict(X_va)
    rf_pred_test = rf.predict(X_te)

    xgb = XGBRegressor(
        n_estimators=400,
        learning_rate=0.04,
        max_depth=6,
        subsample=0.85,
        colsample_bytree=0.85,
        random_state=42,
        early_stopping_rounds=25,
    )
    xgb.fit(X_tr, y_tr, eval_set=[(X_va, y_va)], verbose=False)
    xgb_pred_val = xgb.predict(X_va)
    xgb_pred_test = xgb.predict(X_te)

    # Inverse-RMSE ensemble weights from validation split ONLY
    rf_rmse = float(np.sqrt(mean_squared_error(y_va, rf_pred_val)))
    xgb_rmse = float(np.sqrt(mean_squared_error(y_va, xgb_pred_val)))
    w_rf = (1 / max(rf_rmse, 1e-6))
    w_xgb = (1 / max(xgb_rmse, 1e-6))
    w_sum = w_rf + w_xgb
    w_rf, w_xgb = w_rf / w_sum, w_xgb / w_sum

    ens_pred_test = w_rf * rf_pred_test + w_xgb * xgb_pred_test

    metrics = {
        "horizon_hours": args.horizon,
        "target": args.target,
        "split": {"train": len(X_tr), "val": len(X_va), "test": len(X_te)},
        "random_forest": evaluate(y_te, rf_pred_test),
        "xgboost": evaluate(y_te, xgb_pred_test),
        "ensemble": {
            **evaluate(y_te, ens_pred_test),
            "weights": {"random_forest": round(w_rf, 3), "xgboost": round(w_xgb, 3)},
        },
    }

    Path("ml/models").mkdir(parents=True, exist_ok=True)
    Path("ml/evaluation").mkdir(parents=True, exist_ok=True)
    joblib.dump({"model": rf, "features": feature_cols}, f"ml/models/rf_{args.horizon}h.joblib")
    joblib.dump({"model": xgb, "features": feature_cols}, f"ml/models/xgb_{args.horizon}h.joblib")
    Path(f"ml/evaluation/metrics_{args.horizon}h.json").write_text(json.dumps(metrics, indent=2))
    print(json.dumps(metrics, indent=2))


if __name__ == "__main__":
    main()
