# ATMOSIQ — AI-Powered Air Pollution & Weather Coupled Forecasting System

> **"Breathe Before It Happens."**

[![Next.js](https://img.shields.io/badge/Next.js-15.2-574838?style=flat-square&logo=next.js&logoColor=F5F0E7)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-8C7863?style=flat-square&logo=react&logoColor=F5F0E7)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-B5A38A?style=flat-square&logo=typescript&logoColor=302B25)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-D6C5AC?style=flat-square&logo=tailwindcss&logoColor=302B25)](https://tailwindcss.com/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-574838?style=flat-square&logo=fastapi&logoColor=F5F0E7)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.10+-8C7863?style=flat-square&logo=python&logoColor=F5F0E7)](https://www.python.org/)
[![Leaflet](https://img.shields.io/badge/Leaflet-1.9-B5A38A?style=flat-square&logo=leaflet&logoColor=302B25)](https://leafletjs.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL%20%2F%20PostGIS-Ready-D6C5AC?style=flat-square&logo=postgresql&logoColor=302B25)](https://postgis.net/)

**Repository:** [github.com/manasgupta5501-beep/ATMOSIQ](https://github.com/manasgupta5501-beep/ATMOSIQ)  
**Clone URL:** `https://github.com/manasgupta5501-beep/ATMOSIQ.git`

ATMOSIQ is an AI-powered environmental intelligence platform designed to monitor air quality, analyze weather conditions, forecast pollution trends, identify pollution hotspots, and provide personalized health and safety insights. It combines air quality data, meteorological information, machine learning scaffolding, geospatial visualization, and environmental analytics to help users understand present and future air pollution conditions — presented inside a calm, full-beige luxury editorial interface.

---

## Overview

Air pollution is strongly governed by meteorology. Shallow nocturnal planetary boundary layers (PBL), low wind speeds, high relative humidity, and temperature inversions can trap local emissions close to ground level, while strong daytime mixing, ventilation winds, and rainfall washout actively disperse pollutants.

**Why ATMOSIQ matters:**
- Translates raw pollutant concentrations into official **CPCB National Air Quality Index (NAQI)** categories and plain-language drivers.
- Connects current air quality with **weather parameters** (temperature, humidity, wind vector, pressure, rainfall, PBL height, solar radiation, and inversion risk indicators).
- Extends visibility **24, 48, and 72 hours ahead** with uncertainty bands, spike detection, and cleaner outdoor activity windows.
- Maintains strict **scientific & data transparency**, explicitly distinguishing live feeds, reanalysis data, forecasts, reference verification profiles, and unexecuted ML training metrics.

---

## Key Features

All features below are verified in the existing source code:

- **Editorial Full-Beige Design System** (`frontend/tailwind.config.ts`, `frontend/app/globals.css`) — Warm ivory (`#F5F0E7`), soft beige (`#EDE5D8`), light sand (`#E5DAC9`), cream (`#FAF7F0`), taupe (`#B5A38A`), and dark brown (`#574838`), reserving standard Good → Severe colors strictly for official AQI health indicators.
- **Live Air Quality Monitoring (`/dashboard`)** — Current CPCB NAQI gauge, Atmospheric Intelligence Score, Data Reliability Score, Pollution Tomorrow Preview, and cards for **PM2.5, PM10, NO₂, SO₂, CO, and O₃** with 3-hour comparison deltas, trend arrows, and limit progress bars.
- **Weather Monitoring & Coupling Intelligence (`/weather`)** — Live meteorological metrics (temperature, RH, wind speed/direction, pressure, rainfall, PBL height, solar radiation), computed **Pearson correlation** bar chart (`r`), PBL height vs. PM2.5 coupled chart, vertical temperature inversion indicator, and wind-speed vs. PM2.5 scatter analysis.
- **24 / 48 / 72-Hour AQI Forecasting (`/forecast`)** — Interactive forecast curves with uncertainty bands, model family switcher (`Ensemble`, `XGBoost`, `Random Forest`, `LSTM`, `GRU`), spike detection alerts, recent window overlay, transparent model evaluation registry (`MAE`, `RMSE`, `R²` marked *Awaiting Train* until trained on real datasets), and a hypothetical **What-If Scenario Explorer**.
- **Hyperlocal Pollution Map & Hotspot Tracking (`/explore`)** — Interactive **Leaflet** + OpenStreetMap map with warm neutral styling, toggleable AQI influence circles, monitoring station markers, **NASA FIRMS** fire hotspot markers (live when `FIRMS_MAP_KEY` is set; explicitly tagged reference catalog otherwise), upwind sector lines, `Now / +24h / +48h / +72h` time slider, and station detail drawer.
- **Smart Health & Safety Center (`/health`)** — Sensitivity profile selector (General, Children, Senior Citizens, Asthma-Sensitive, Respiratory-Sensitive, Outdoor Workers), tailored precautions, outdoor activity matrix, **Better Outdoor Window** finder, smart alerts, non-diagnostic **Exposure Estimator**, and downloadable `.txt` **Environmental Intelligence Report**.
- **Historical Environmental Analytics (`/analytics`)** — Daily, monthly, and seasonal aggregation charts, location/date-range/pollutant filters, wind/rain correlation stats, peak-episode table, and **CSV export**.
- **Official CPCB NAQI Breakpoint Calculator (`/about`)** — Interactive multi-pollutant sub-index calculator, complete breakpoint tables, data provenance matrix, and scientific scope documentation.
- **Explainable Diagnostics** — *"Why Is My Air…?"* factor attribution cards, data-source provenance banner (`Auto Live` vs. `Reference Mode` toggle), and multi-city comparison across 9 Indian monitoring hubs.

---

## Screenshots

> **Screenshots coming soon.** Live UI captures will be added here after deployment.
>
> | Page | Preview |
> |---|---|
> | Landing Page (`/`) | _Placeholder — add screenshot_ |
> | Live Air Quality Dashboard (`/dashboard`) | _Placeholder — add screenshot_ |
> | 72-Hour Forecasting (`/forecast`) | _Placeholder — add screenshot_ |
> | Interactive Pollution Map (`/explore`) | _Placeholder — add screenshot_ |
> | Weather–Pollution Coupling (`/weather`) | _Placeholder — add screenshot_ |
> | Health & Safety Center (`/health`) | _Placeholder — add screenshot_ |

---

## Technology Stack

Verified strictly from `frontend/package.json`, `backend/requirements.txt`, and `ml/`:

| Layer | Technologies Used |
|---|---|
| **Frontend** | Next.js `15.2`, React `19`, TypeScript `5.8`, Tailwind CSS `3.4`, Framer Motion `12`, Recharts `2.15`, Leaflet `1.9`, Lucide React |
| **Backend API** | Python, FastAPI `0.115+`, Uvicorn, Pydantic v2 (`pydantic-settings`), HTTPX |
| **Database Layer** | SQLAlchemy `2.0`, GeoAlchemy2 (`psycopg2-binary`) — PostgreSQL + PostGIS ready with local SQLite fallback |
| **Machine Learning** | Pandas, NumPy, Scikit-learn (Random Forest), XGBoost, Joblib, optional PyTorch (`LSTM` / `GRU` in `ml/training/sequence_models.py`) |
| **Testing & Tooling** | Pytest (`backend/tests/test_aqi.py`), PostCSS, Autoprefixer |

---

## Project Architecture

```mermaid
flowchart LR
    U[User Browser] --> FE[Next.js Frontend\nApp Router + Recharts + Leaflet]
    FE --> BFF[Next.js API Routes\n/api/air-quality · /api/fires\n/api/stations · /api/history]
    BFF -->|When BACKEND_API_URL set| BE[FastAPI Backend\n/api/v1/*]
    BFF -->|Direct Live Fallback| OM[Open-Meteo Weather\n& CAMS Air Quality]
    BFF -->|When FIRMS_MAP_KEY set| FIRMS[NASA FIRMS VIIRS CSV]
    BE --> OM
    BE --> OAQ[OpenAQ v3 Adapter]
    BE --> FIRMS
    BE --> DB[(PostgreSQL / PostGIS\nor local SQLite)]
    ML[ML Pipeline /ml\nRF · XGBoost · LSTM/GRU] --> ART[ml/models & ml/evaluation]
```

### Folder Structure

```text
ATMOSIQ/
├── frontend/
│   ├── app/
│   │   ├── page.tsx                  # Editorial landing page
│   │   ├── dashboard/page.tsx        # Live AQI dashboard
│   │   ├── forecast/page.tsx         # 24/48/72h forecasting & What-If explorer
│   │   ├── weather/page.tsx          # Weather–pollution coupling intelligence
│   │   ├── explore/page.tsx          # Interactive Leaflet map & fire hotspots
│   │   ├── health/page.tsx           # Smart health & safety center
│   │   ├── analytics/page.tsx        # Historical analytics & CSV export
│   │   ├── about/page.tsx            # CPCB NAQI calculator & methodology
│   │   └── api/                      # Next.js API route handlers (BFF proxy)
│   ├── components/
│   │   ├── layout/                   # Navbar & Footer
│   │   ├── maps/                     # Pure Leaflet PollutionMap component
│   │   └── ui/                       # AQIBadge, DataBadge, SourceBanner, Skeleton, Toast
│   ├── hooks/                        # AtmosphereProvider context
│   ├── lib/                          # CPCB NAQI engine, health engine, data helpers
│   ├── public/images/                # Editorial beige visual assets (10 images)
│   ├── types/                        # Shared TypeScript interfaces
│   ├── .env.example
│   └── package.json
├── backend/
│   ├── app/
│   │   ├── api/routes.py             # FastAPI /api/v1 REST endpoints
│   │   ├── core/config.py            # Pydantic settings
│   │   ├── data_ingestion/           # Open-Meteo, OpenAQ, FIRMS provider adapters
│   │   ├── health/advisory.py        # Health precaution service
│   │   ├── models/entities.py        # SQLAlchemy ORM models
│   │   ├── pollution/aqi.py          # Official CPCB NAQI calculation module
│   │   └── weather/coupling.py       # Correlation, inversion & WRF-Chem hook
│   ├── tests/test_aqi.py             # Unit tests for CPCB breakpoints & advisory
│   ├── main.py                       # FastAPI entrypoint
│   ├── requirements.txt
│   └── .env.example
├── ml/
│   ├── preprocessing/clean.py        # Timestamp alignment & outlier bounds
│   ├── feature_engineering/          # Cyclical time, wind u/v, lags & rolling stats
│   ├── training/
│   │   ├── train_models.py           # Chronological 70/15/15 RF + XGB + Ensemble trainer
│   │   └── sequence_models.py        # Optional PyTorch LSTM / GRU architectures
│   └── README.md
├── .gitignore
└── README.md
```

---

## Installation and Setup

### Prerequisites
- **Node.js** `>= 18` and **npm**
- **Python** `>= 3.10` (only required for the optional FastAPI backend and ML training scripts)
- **Git**

### 1. Clone the Repository

```bash
git clone https://github.com/manasgupta5501-beep/ATMOSIQ.git
cd ATMOSIQ
```

### 2. Frontend Setup & Run

The frontend works standalone out of the box, fetching live hourly weather and atmospheric composition data from Open-Meteo when internet access is available.

```bash
cd frontend
npm install
# Optional: configure environment variables
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

To create a production build:

```bash
npm run build
npm run start
```

### 3. Backend Setup & Run (Optional)

```bash
cd backend
python -m venv .venv
# Windows (PowerShell):
.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
uvicorn main:app --reload --port 8000
```

Interactive OpenAPI documentation is served at `http://localhost:8000/docs`.

Run backend unit tests:

```bash
pytest
```

### 4. ML Training Pipeline (Optional)

Provide an hourly CSV dataset matching the schema documented in `ml/README.md`, then run chronological 70/15/15 training from the repository root:

```bash
python -m ml.training.train_models --input ml/datasets/station_hourly.csv --horizon 24
```

This writes trained `.joblib` artifacts to `ml/models/` and genuine out-of-sample `MAE`, `RMSE`, and `R²` metrics to `ml/evaluation/metrics_24h.json`.

---

## Environment Variables

Template files are provided at `frontend/.env.example` and `backend/.env.example`. Never commit real `.env` or `.env.local` files.

### Frontend (`frontend/.env.local`)
| Variable | Required | Description |
|---|---|---|
| `BACKEND_API_URL` | No | Optional FastAPI base URL (e.g., `http://localhost:8000`) |
| `NEXT_PUBLIC_API_URL` | No | Optional public FastAPI base URL |
| `FIRMS_MAP_KEY` | No | Enables live NASA FIRMS VIIRS CSV feed in `/api/fires` |
| `OPENAQ_API_KEY` | No | Updates source availability badge for OpenAQ v3 |

### Backend (`backend/.env`)
| Variable | Required | Description |
|---|---|---|
| `ENVIRONMENT` | No | Runtime mode (default: `development`) |
| `DATABASE_URL` | No | SQLAlchemy URL (default: `sqlite:///./atmosiq_local.db`; supports PostgreSQL/PostGIS) |
| `CORS_ORIGINS` | No | Comma-separated allowed origins (default: `http://localhost:3000,http://127.0.0.1:3000`) |
| `CPCB_API_KEY` | No | Enables CPCB source status flag |
| `OPENAQ_API_KEY` | No | Enables OpenAQ v3 adapter (`fetch_openaq_status`) |
| `FIRMS_MAP_KEY` | No | Enables live NASA FIRMS VIIRS feed |
| `CDS_API_URL` / `CDS_API_KEY` | No | ECMWF ERA5 reanalysis credentials |
| `IMD_API_KEY` | No | IMD meteorological access key |

---

## API Documentation

### Next.js Frontend API Routes (`frontend/app/api/`)

| Method | Endpoint | Query Parameters | Description |
|---|---|---|---|
| `GET` | `/api/air-quality` | `location` (default: `lucknow`), `mode` (`reference` optional) | Proxies FastAPI if configured, fetches live Open-Meteo weather + CAMS AQ, or falls back to clearly labeled Reference Verification Mode |
| `GET` | `/api/fires` | `location` (default: `lucknow`) | Returns live NASA FIRMS VIIRS thermal anomalies when `FIRMS_MAP_KEY` is set, otherwise an explicitly labeled reference catalog |
| `GET` | `/api/stations` | — | Returns summary grid for configured monitoring locations |
| `GET` | `/api/history` | `location`, `days` (`7–730`), `format` (`csv` optional) | Returns historical verification series as JSON or downloadable CSV |

### FastAPI Backend Endpoints (`backend/app/api/routes.py`)

| Method | Endpoint | Query Parameters | Description |
|---|---|---|---|
| `GET` | `/api/v1/health` | — | Service health check and UTC timestamp |
| `GET` | `/api/v1/locations` | — | Lists configured Indian monitoring hubs |
| `GET` | `/api/v1/sources/status` | — | Reports configured vs. key-required upstream providers |
| `GET` | `/api/v1/air-quality/live` | `location` (default: `lucknow`) | Fetches live Open-Meteo coupled weather + CAMS pollutants, computes CPCB NAQI and inversion risk |
| `GET` | `/api/v1/sources/fires` | — | Returns NASA FIRMS CSV feed when `FIRMS_MAP_KEY` is configured |
| `GET` | `/api/v1/health-advisory` | `aqi` (`0–500`), `pm25` (`>=0`), `group` (default: `general`) | Generates sensitivity-weighted precautions and risk tier |

---

## Data Sources & Transparency

| Source | Integration Status | Data Type |
|---|---|---|
| **Open-Meteo Weather & Air Quality** | Live HTTP integration (no key required) | Numerical weather forecast, PBL height, solar radiation, and Copernicus CAMS composition |
| **NASA FIRMS (VIIRS)** | Live when `FIRMS_MAP_KEY` is configured | Near-real-time satellite thermal anomaly detections |
| **OpenAQ v3** | Backend HTTP adapter (`OPENAQ_API_KEY` required) | Ground station cross-validation |
| **CPCB / IMD / ECMWF ERA5** | Environment configuration & interface ready | Ground observations & historical reanalysis |
| **Reference Verification Mode** | Explicit offline fallback | Deterministic benchmark series computed with official CPCB breakpoints — **never disguised as live readings** |

**Scientific Boundaries:**
- Statistical weather–pollution correlations and ML forecasts are **not** fully coupled atmospheric chemistry simulations (such as WRF-Chem).
- Satellite fire hotspot detections indicate thermal anomalies only and do **not** prove ground-level pollution causation without trajectory modeling (such as HYSPLIT).
- ML accuracy metrics (`MAE`, `RMSE`, `R²`) are intentionally shown as *Awaiting Train* until chronological training is run on real station data.
- Health exposure estimates are informational public-health references, not medical diagnoses.

---

## Future Scope (Planned)

- Automated ingestion and fusion of live CPCB ground station observations into PostgreSQL/PostGIS.
- End-to-end training, versioning, and automated SHAP explainability integration for XGBoost, Random Forest, LSTM, and GRU models.
- Historical ERA5 reanalysis integration for measured vertical temperature lapse-rate (`ΔT/Δz`) inversions.
- Integration hooks for HYSPLIT backward/forward trajectory analysis and WRF-Chem coupled chemistry model outputs.
- Expanded hyperlocal station network and real-time push alerts.

---

## License

This project currently has **no specified open-source license**. All rights remain with the repository owner until a license file is added.
