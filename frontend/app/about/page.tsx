"use client";

import React, { useState } from "react";
import { AQIBadge } from "@/components/ui/AQIBadge";
import { computeCPCBNAQI, CPCB_BREAKPOINTS, POLLUTANT_META } from "@/lib/aqi";
import type { PollutantKey } from "@/types/atmosiq";

const SOURCES_LIST = [
  {
    name: "Open-Meteo Weather & Air Quality",
    type: "Live NWP + CAMS",
    desc: "Hourly weather, PBL height, solar radiation, rainfall, and Copernicus CAMS atmospheric composition without requiring an API key.",
  },
  {
    name: "CPCB Continuous Stations",
    type: "Ground Observation",
    desc: "Official Indian regulatory continuous ambient air quality stations (adapter ready in backend/app/data_ingestion/cpcb.py).",
  },
  {
    name: "OpenAQ v3 Network",
    type: "Ground Observation",
    desc: "Supplemental open monitoring stations normalized into consistent µg/m³ and UTC timestamps.",
  },
  {
    name: "ECMWF ERA5 Reanalysis",
    type: "Reanalysis",
    desc: "Historical hourly boundary-layer, wind, pressure, and vertical profile inputs for ML model training.",
  },
  {
    name: "IMD Observations & Forecasts",
    type: "Regional Met.",
    desc: "Subject to credentialed access; interface ready alongside global numerical weather feeds.",
  },
  {
    name: "NASA FIRMS (VIIRS/MODIS)",
    type: "Satellite Detection",
    desc: "Near-real-time thermal anomaly detections for upwind fire screening (requires FIRMS_MAP_KEY).",
  },
];

export default function AboutPage() {
  const [pm25, setPm25] = useState(84);
  const [pm10, setPm10] = useState(142);
  const [no2, setNo2] = useState(48);
  const [so2, setSo2] = useState(16);
  const [co, setCo] = useState(1.2);
  const [o3, setO3] = useState(56);

  const calc = computeCPCBNAQI({ pm25, pm10, no2, so2, co, o3 });

  return (
    <div className="bg-ivory py-12 sm:py-16">
      <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
        {/* Intro */}
        <div className="mx-auto max-w-3xl text-center">
          <p className="section-eyebrow">About ATMOSIQ</p>
          <h1 className="section-title mt-3">
            Environmental Science, Presented With Editorial Clarity.
          </h1>
          <p className="mt-5 font-display text-2xl italic text-muted-brown">
            “Breathe Before It Happens.”
          </p>
          <p className="mt-5 text-sm leading-relaxed text-warm-gray sm:text-base">
            ATMOSIQ bridges ground air quality observations, numerical weather
            data, boundary-layer physics, satellite thermal detections, and
            transparent machine-learning forecasting inside a calm, trustworthy
            research interface.
          </p>
        </div>

        {/* Interactive Official CPCB NAQI Calculator */}
        <section id="methodology" className="mt-16 editorial-card p-6 sm:p-8">
          <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="section-eyebrow">Live Verification Tool</p>
              <h2 className="mt-1 font-serif text-3xl text-dark-brown">
                Official CPCB NAQI Breakpoint Calculator
              </h2>
              <p className="mt-1 text-xs text-warm-gray">
                Adjust concentrations to inspect individual sub-indices and how
                the dominant pollutant determines overall NAQI.
              </p>
            </div>
            <div className="text-right">
              <p className="font-serif text-5xl font-medium tabular-nums text-charcoal">
                {calc.aqi}
              </p>
              <AQIBadge value={calc.aqi} size="md" className="mt-1" />
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { key: "pm25" as PollutantKey, val: pm25, set: setPm25, max: 350, step: 1 },
              { key: "pm10" as PollutantKey, val: pm10, set: setPm10, max: 500, step: 1 },
              { key: "no2" as PollutantKey, val: no2, set: setNo2, max: 400, step: 1 },
              { key: "so2" as PollutantKey, val: so2, set: setSo2, max: 400, step: 1 },
              { key: "co" as PollutantKey, val: co, set: setCo, max: 20, step: 0.1 },
              { key: "o3" as PollutantKey, val: o3, set: setO3, max: 300, step: 1 },
            ].map((item) => {
              const meta = POLLUTANT_META[item.key];
              const sub = calc.subIndices[item.key];
              return (
                <div
                  key={item.key}
                  className="rounded-2xl border border-border-beige bg-ivory p-4"
                >
                  <div className="flex items-baseline justify-between">
                    <span className="font-serif text-lg text-dark-brown">
                      {meta.formula}
                    </span>
                    <span className="text-xs font-semibold tabular-nums text-charcoal">
                      {item.val} {meta.unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={item.max}
                    step={item.step}
                    value={item.val}
                    onChange={(e) => item.set(Number(e.target.value))}
                    className="mt-3 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-sand accent-[#574838]"
                  />
                  <div className="mt-2 flex justify-between text-[11px] text-warm-gray">
                    <span>Sub-Index: {sub ?? "—"}</span>
                    <span>
                      {calc.dominantPollutant === item.key ? "Dominant" : `Limit ${meta.limit24h}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-8 overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead>
                <tr className="border-b border-border-beige text-[10px] uppercase tracking-[0.15em] text-muted-brown">
                  <th className="py-2">Pollutant</th>
                  <th className="py-2">Good (0–50)</th>
                  <th className="py-2">Satisfactory (51–100)</th>
                  <th className="py-2">Moderate (101–200)</th>
                  <th className="py-2">Poor (201–300)</th>
                  <th className="py-2">Very Poor (301–400)</th>
                  <th className="py-2">Severe (401–500)</th>
                </tr>
              </thead>
              <tbody>
                {(Object.keys(CPCB_BREAKPOINTS) as PollutantKey[]).map((k) => (
                  <tr key={k} className="border-b border-border-beige/50">
                    <td className="py-2 font-semibold text-charcoal">
                      {POLLUTANT_META[k].formula}{" "}
                      <span className="font-normal text-warm-gray">
                        ({POLLUTANT_META[k].unit})
                      </span>
                    </td>
                    {CPCB_BREAKPOINTS[k].map((b, i) => (
                      <td key={i} className="py-2 tabular-nums text-warm-gray">
                        {b.cLow}–{b.cHigh}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Data Sources & Provenance */}
        <section id="sources" className="mt-16">
          <div className="mb-8">
            <p className="section-eyebrow">Data Fusion Architecture</p>
            <h2 className="section-title mt-2">
              Supported Sources & Provenance Policy
            </h2>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {SOURCES_LIST.map((s) => (
              <div key={s.name} className="editorial-card p-6">
                <span className="rounded-full border border-border-btn bg-beige px-3 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-dark-brown">
                  {s.type}
                </span>
                <h3 className="mt-3 font-serif text-xl text-dark-brown">
                  {s.name}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-warm-gray">
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Scientific Credibility & Extensibility */}
        <section className="mt-16 rounded-editorial border border-border-beige bg-beige/70 p-7 sm:p-10">
          <p className="section-eyebrow">Scientific Integrity</p>
          <h2 className="mt-2 font-serif text-3xl text-dark-brown">
            Honest Boundaries & Extensible Coupled Architecture
          </h2>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            <div>
              <h3 className="font-serif text-xl text-charcoal">
                No Fabricated Telemetry
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-warm-gray">
                Live feeds, missing credentials, and offline reference profiles
                are explicitly labeled across every screen.
              </p>
            </div>
            <div>
              <h3 className="font-serif text-xl text-charcoal">
                No Invented Accuracy
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-warm-gray">
                ML evaluation metrics (MAE, RMSE, R²) remain marked awaiting
                training until chronological splits are executed on real datasets.
              </p>
            </div>
            <div>
              <h3 className="font-serif text-xl text-charcoal">
                WRF-Chem & HYSPLIT Ready
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-warm-gray">
                Modular FastAPI adapters separate statistical correlation from
                future physics-based coupled chemistry and trajectory modeling.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
