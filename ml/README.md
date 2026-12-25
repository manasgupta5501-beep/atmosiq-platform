# ATMOSIQ ML Forecasting Pipeline

Contains preprocessing, leakage-free lag/meteorological feature engineering, chronological trainers (Random Forest, XGBoost, LSTM/GRU PyTorch architectures, and inverse-RMSE Ensemble), and inference utilities.

## Expected CSV Schema (`ml/datasets/station_hourly.csv`)
`timestamp,pm25,pm10,no2,so2,co,o3,temperature_c,humidity_pct,wind_speed_kmh,wind_direction_deg,pressure_hpa,rainfall_mm,pbl_height_m,solar_radiation_wm2`

## Train & Evaluate (Strictly Chronological 70/15/15 Split)
```bash
python -m ml.training.train_models --input ml/datasets/station_hourly.csv --horizon 24
python -m ml.training.train_models --input ml/datasets/station_hourly.csv --horizon 48
python -m ml.training.train_models --input ml/datasets/station_hourly.csv --horizon 72
```
Generated artifacts:
- `ml/models/rf_{h}h.joblib`
- `ml/models/xgb_{h}h.joblib`
- `ml/evaluation/metrics_{h}h.json` (real out-of-sample MAE, RMSE, R²)
