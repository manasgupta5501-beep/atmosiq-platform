"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, FlaskConical, Info, Sparkles } from "lucide-react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AQIBadge } from "@/components/ui/AQIBadge";
import { DataBadge } from "@/components/ui/DataBadge";
import { SourceBanner } from "@/components/ui/SourceBanner";
import { useAtmosphere } from "@/hooks/useAtmosphere";
import {
  buildForecastSeries,
  computeWhatIfScenario,
  MODEL_REGISTRY,
} from "@/lib/environmental-data";
import type { ForecastModelKey } from "@/types/atmosiq";

export default function ForecastPage() {
  const { snapshot } = useAtmosphere();
  const [horizon, setHorizon] = useState<24 | 48 | 72>(72);
  const [model, setModel] = useState<ForecastModelKey>("ensemble");
  const [metric, setMetric] = useState<"aqi" | "pm25" | "pm10" | "no2" | "o3">("aqi");

  // What-If Scenario Explorer controls (hypothetical only)
  const [windDelta, setWindDelta] = useState(0);
  const [trafficDelta, setTrafficDelta] = useState(0);
  const [pblDelta, setPblDelta] = useState(0);
  const [rainMm, setRainMm] = useState(0);

  const series = useMemo(
    () => buildForecastSeries(snapshot, horizon, model),
    [snapshot, horizon, model]
  );

  const spikes = useMemo(
    () => series.filter((pt) => pt.isSpike),
    [series]
  );

  const whatIf = useMemo(
    () =>
      computeWhatIfScenario(snapshot, {
        windDeltaPct: windDelta,
        trafficDeltaPct: trafficDelta,
        pblDeltaPct: pblDelta,
        rainfallMm: rainMm,
      }),
    [snapshot, windDelta, trafficDelta, pblDelta, rainMm]
  );

  const actualVsPred = useMemo(
    () =>
      series
        .filter((p) => p.actualAqi !== null && p.actualAqi !== undefined)
        .map((p) => ({
          label: p.label,
          actual: p.actualAqi,
          predicted: p.aqi,
        })),
    [series]
  );

  const peakPt = useMemo(
    () => series.reduce((m, pt) => (pt.aqi > m.aqi ? pt : m), series[0]),
    [series]
  );
  const minPt = useMemo(
    () => series.reduce((m, pt) => (pt.aqi < m.aqi ? pt : m), series[0]),
    [series]
  );

  return (
    <div className="bg-ivory py-10 sm:py-14">
      <div className="mx-auto max-w-[1340px] px-5 sm:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="section-eyebrow">Predictive Atmospheric Engine</p>
            <h1 className="section-title mt-2">
              24 / 48 / 72-Hour AQI Forecasting
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-warm-gray">
              Multi-horizon prediction trajectories, uncertainty intervals, spike
              detection, transparent model evaluation registry, and hypothetical
              what-if sensitivity explorer for {snapshot.location.name}.
            </p>
          </div>
          <div className="inline-flex rounded-full border border-border-btn bg-cream p-1 text-xs">
            {([24, 48, 72] as const).map((h) => (
              <button
                key={h}
                onClick={() => setHorizon(h)}
                className={`rounded-full px-4 py-1.5 font-medium transition ${
                  horizon === h
                    ? "bg-taupe text-charcoal"
                    : "text-warm-gray hover:text-dark-brown"
                }`}
              >
                {h} Hours
              </button>
            ))}
          </div>
        </div>

        <SourceBanner />

        {/* Model + Pollutant Controls */}
        <div className="mb-8 grid gap-4 md:grid-cols-2">
          <div className="editorial-card flex flex-wrap items-center gap-2 p-4">
            <span className="mr-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-brown">
              Model Family
            </span>
            {MODEL_REGISTRY.map((m) => (
              <button
                key={m.model}
                onClick={() => setModel(m.model)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  model === m.model
                    ? "border-taupe bg-sand text-charcoal"
                    : "border-border-beige bg-ivory text-warm-gray hover:text-dark-brown"
                }`}
              >
                {m.model === "random_forest"
                  ? "Random Forest"
                  : m.model.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="editorial-card flex flex-wrap items-center gap-2 p-4">
            <span className="mr-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-brown">
              Target Variable
            </span>
            {(["aqi", "pm25", "pm10", "no2", "o3"] as const).map((k) => (
              <button
                key={k}
                onClick={() => setMetric(k)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium uppercase transition ${
                  metric === k
                    ? "border-taupe bg-sand text-charcoal"
                    : "border-border-beige bg-ivory text-warm-gray hover:text-dark-brown"
                }`}
              >
                {k === "pm25" ? "PM2.5" : k === "pm10" ? "PM10" : k}
              </button>
            ))}
          </div>
        </div>

        {/* Summary Strip */}
        <div className="mb-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="editorial-card p-5">
            <p className="text-[11px] uppercase tracking-[0.16em] text-warm-gray">
              Forecast Peak ({horizon}h)
            </p>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="font-serif text-4xl tabular-nums text-charcoal">
                {peakPt?.aqi ?? snapshot.aqi}
              </span>
              <AQIBadge value={peakPt?.aqi ?? snapshot.aqi} size="sm" />
            </div>
            <p className="mt-2 text-xs text-warm-gray">
              Expected around {peakPt?.label}
            </p>
          </div>
          <div className="editorial-card p-5">
            <p className="text-[11px] uppercase tracking-[0.16em] text-warm-gray">
              Cleanest Hour ({horizon}h)
            </p>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="font-serif text-4xl tabular-nums text-charcoal">
                {minPt?.aqi ?? snapshot.aqi}
              </span>
              <AQIBadge value={minPt?.aqi ?? snapshot.aqi} size="sm" />
            </div>
            <p className="mt-2 text-xs text-warm-gray">
              Expected around {minPt?.label}
            </p>
          </div>
          <div className="editorial-card p-5">
            <p className="text-[11px] uppercase tracking-[0.16em] text-warm-gray">
              Spike Hours Flagged
            </p>
            <p className="mt-2 font-serif text-4xl tabular-nums text-charcoal">
              {spikes.length}
            </p>
            <p className="mt-2 text-xs text-warm-gray">
              Threshold ≥ {Math.max(220, snapshot.aqi + 40)} AQI
            </p>
          </div>
          <div className="editorial-card p-5">
            <p className="text-[11px] uppercase tracking-[0.16em] text-warm-gray">
              Mean Confidence
            </p>
            <p className="mt-2 font-serif text-4xl tabular-nums text-charcoal">
              {Math.round(
                series.reduce((a, b) => a + b.confidencePct, 0) /
                  Math.max(1, series.length)
              )}
              %
            </p>
            <p className="mt-2 text-xs text-warm-gray">
              Widens smoothly over longer lead times
            </p>
          </div>
        </div>

        {/* Main Forecast Chart with Prediction Interval Band */}
        <div className="editorial-card p-6 sm:p-8">
          <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl text-dark-brown">
                {horizon}-Hour {metric.toUpperCase()} Trajectory & Uncertainty Band
              </h2>
              <p className="mt-1 text-xs text-warm-gray">
                Showing model profile offset on{" "}
                {snapshot.dataStatus === "live"
                  ? "live Open-Meteo / CAMS atmospheric forecast"
                  : "reference verification baseline"}
                .
              </p>
            </div>
            <DataBadge status={snapshot.dataStatus === "live" ? "forecast" : "reference_demo"} />
          </div>

          <div className="h-[340px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={series}
                margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="bandFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D6C5AC" stopOpacity={0.55} />
                    <stop offset="95%" stopColor="#EDE5D8" stopOpacity={0.12} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#E5DAC9" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#82786B", fontSize: 10 }}
                  axisLine={{ stroke: "#DED4C5" }}
                  tickLine={false}
                  interval={horizon === 24 ? 2 : horizon === 48 ? 5 : 8}
                />
                <YAxis
                  tick={{ fill: "#82786B", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FAF7F0",
                    borderColor: "#DED4C5",
                    borderRadius: "14px",
                    fontSize: "12px",
                  }}
                />
                {metric === "aqi" && (
                  <Area
                    type="monotone"
                    dataKey="aqiUpper"
                    name="Upper 90% Bound"
                    stroke="transparent"
                    fill="url(#bandFill)"
                  />
                )}
                {metric === "aqi" && (
                  <Area
                    type="monotone"
                    dataKey="aqiLower"
                    name="Lower 90% Bound"
                    stroke="transparent"
                    fill="#FAF7F0"
                    fillOpacity={0.85}
                  />
                )}
                <Line
                  type="monotone"
                  dataKey={metric}
                  name={`Forecast ${metric.toUpperCase()}`}
                  stroke="#574838"
                  strokeWidth={2.5}
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Actual vs Predicted & Spike Detection */}
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="editorial-card p-6 sm:p-7 lg:col-span-7">
            <h2 className="font-serif text-2xl text-dark-brown">
              Recent Window Comparison
            </h2>
            <p className="mb-4 text-xs text-warm-gray">
              Overlaying recent baseline trace vs projected horizon trace
            </p>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={actualVsPred}
                  margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                >
                  <CartesianGrid stroke="#E5DAC9" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: "#82786B", fontSize: 10 }} />
                  <YAxis tick={{ fill: "#82786B", fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#FAF7F0",
                      borderColor: "#DED4C5",
                      borderRadius: "14px",
                      fontSize: "12px",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="actual"
                    name="Prior 12h Trace"
                    stroke="#B5A38A"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                  />
                  <Line
                    type="monotone"
                    dataKey="predicted"
                    name="Forecast Trace"
                    stroke="#574838"
                    strokeWidth={2.2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="editorial-card p-6 sm:p-7 lg:col-span-5">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-muted-brown" />
              <h2 className="font-serif text-2xl text-dark-brown">
                Pollution Spike Detection
              </h2>
            </div>
            <p className="mt-1 text-xs text-warm-gray">
              Automated screening of rapid accumulation windows
            </p>
            <div className="mt-4 max-h-[260px] space-y-3 overflow-y-auto pr-1">
              {spikes.length === 0 ? (
                <div className="rounded-2xl border border-border-beige bg-ivory p-5 text-xs text-warm-gray">
                  No major spike episodes exceeding threshold detected inside this{" "}
                  {horizon}-hour horizon.
                </div>
              ) : (
                spikes.slice(0, 6).map((sp) => (
                  <div
                    key={sp.timestamp}
                    className="rounded-2xl border border-border-beige bg-ivory p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-charcoal">
                        +{sp.horizonHour}h · {sp.label}
                      </span>
                      <AQIBadge value={sp.aqi} size="sm" />
                    </div>
                    <p className="mt-1 text-xs text-warm-gray">
                      Projected AQI {sp.aqi} (PM2.5 {sp.pm25} µg/m³). {sp.spikeReason}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Transparent Model Evaluation Metrics */}
        <section className="mt-10 rounded-editorial border border-border-beige bg-beige/65 p-6 sm:p-7">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="section-eyebrow">Chronological Validation Protocol</p>
              <h2 className="mt-1 font-serif text-2xl text-dark-brown">
                Model Accuracy Registry (MAE · RMSE · R²)
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border-btn bg-cream px-3 py-1 text-[11px] text-dark-brown">
              <Info className="h-3.5 w-3.5 text-muted-brown" />
              No synthetic or invented accuracy scores
            </span>
          </div>
          <p className="mb-5 text-xs leading-relaxed text-warm-gray">
            Run <code className="rounded bg-cream px-1.5 py-0.5 text-charcoal">python ml/training/train_models.py</code>{" "}
            against historical station/ERA5 CSV datasets to execute chronological 70/15/15
            splits and populate verified out-of-sample MAE, RMSE, and R² values into{" "}
            <code className="rounded bg-cream px-1.5 py-0.5 text-charcoal">ml/evaluation/metrics.json</code>.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead>
                <tr className="border-b border-border-beige text-[10px] uppercase tracking-[0.16em] text-muted-brown">
                  <th className="py-2.5">Model Architecture</th>
                  <th className="py-2.5">Status</th>
                  <th className="py-2.5">MAE</th>
                  <th className="py-2.5">RMSE</th>
                  <th className="py-2.5">R²</th>
                  <th className="py-2.5">Validation Split</th>
                </tr>
              </thead>
              <tbody>
                {MODEL_REGISTRY.map((m) => (
                  <tr
                    key={m.model}
                    className={`border-b border-border-beige/60 ${
                      m.model === model ? "bg-cream/90" : ""
                    }`}
                  >
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-charcoal">{m.label}</p>
                      <p className="text-[11px] text-warm-gray">{m.notes}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <DataBadge status="unavailable" customLabel="Awaiting Train" />
                    </td>
                    <td className="py-3 pr-4 font-mono text-warm-gray">
                      {m.mae ?? "—"}
                    </td>
                    <td className="py-3 pr-4 font-mono text-warm-gray">
                      {m.rmse ?? "—"}
                    </td>
                    <td className="py-3 pr-4 font-mono text-warm-gray">
                      {m.r2 ?? "—"}
                    </td>
                    <td className="py-3 text-warm-gray">{m.splitInfo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* What-If Scenario Explorer (Clearly Hypothetical) */}
        <section className="mt-10 editorial-card p-6 sm:p-8">
          <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <FlaskConical className="h-4 w-4 text-muted-brown" />
                <p className="section-eyebrow">What-If Scenario Explorer</p>
              </div>
              <h2 className="mt-1 font-serif text-2xl text-dark-brown">
                Hypothetical Atmospheric Sensitivity Run
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-muted-brown/40 bg-sand/70 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-dark-brown">
              <Sparkles className="h-3 w-3" />
              Hypothetical — Not an Actual Forecast
            </span>
          </div>

          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              {[
                {
                  label: "Wind Speed Change",
                  value: windDelta,
                  min: -40,
                  max: 80,
                  unit: "%",
                  setter: setWindDelta,
                },
                {
                  label: "Local Traffic / Emission Load",
                  value: trafficDelta,
                  min: -50,
                  max: 50,
                  unit: "%",
                  setter: setTrafficDelta,
                },
                {
                  label: "Boundary Layer Height Change",
                  value: pblDelta,
                  min: -40,
                  max: 80,
                  unit: "%",
                  setter: setPblDelta,
                },
                {
                  label: "Simulated Rainfall Washout",
                  value: rainMm,
                  min: 0,
                  max: 20,
                  unit: " mm",
                  setter: setRainMm,
                },
              ].map((s) => (
                <div key={s.label}>
                  <div className="mb-1.5 flex justify-between text-xs">
                    <span className="font-medium text-charcoal">{s.label}</span>
                    <span className="font-mono text-dark-brown">
                      {s.value > 0 ? `+${s.value}` : s.value}
                      {s.unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={s.min}
                    max={s.max}
                    value={s.value}
                    onChange={(e) => s.setter(Number(e.target.value))}
                    className="h-2 w-full cursor-pointer appearance-none rounded-full bg-sand accent-[#574838]"
                  />
                </div>
              ))}
              <button
                onClick={() => {
                  setWindDelta(0);
                  setTrafficDelta(0);
                  setPblDelta(0);
                  setRainMm(0);
                }}
                className="btn-secondary py-2 text-xs"
              >
                Reset to Baseline
              </button>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-border-beige bg-ivory p-6 lg:col-span-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-brown">
                  Hypothetical Outcome
                </p>
                <div className="mt-4 flex items-baseline justify-between gap-4">
                  <div>
                    <p className="text-xs text-warm-gray">Baseline AQI</p>
                    <p className="font-serif text-3xl text-warm-gray">
                      {snapshot.aqi}
                    </p>
                  </div>
                  <span className="text-xl text-muted-brown">→</span>
                  <div className="text-right">
                    <p className="text-xs text-warm-gray">Scenario AQI</p>
                    <p className="font-serif text-5xl font-medium text-charcoal">
                      {whatIf.scenarioAqi}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <AQIBadge value={whatIf.scenarioAqi} size="md" />
                  <span className="text-xs font-semibold tabular-nums text-dark-brown">
                    {whatIf.deltaAqi > 0
                      ? `+${whatIf.deltaAqi}`
                      : whatIf.deltaAqi}{" "}
                    AQI delta
                  </span>
                </div>
                <p className="mt-4 text-xs leading-relaxed text-warm-gray">
                  {whatIf.explanation}
                </p>
              </div>
              <p className="mt-5 border-t border-border-beige pt-3 text-[11px] text-warm-gray">
                Simplified multiplicative sensitivity test only. Does not replace
                WRF-Chem or coupled chemical-transport atmospheric modeling.
              </p>
            </div>
          </div>
        </section>

        {/* Hourly Forecast Table */}
        <section className="mt-10 editorial-card p-6 sm:p-7">
          <h2 className="mb-4 font-serif text-2xl text-dark-brown">
            Hourly Forecast Schedule
          </h2>
          <div className="max-h-[380px] overflow-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="sticky top-0 bg-cream">
                <tr className="border-b border-border-beige text-[10px] uppercase tracking-[0.15em] text-muted-brown">
                  <th className="py-2.5">Lead</th>
                  <th className="py-2.5">Time</th>
                  <th className="py-2.5">AQI</th>
                  <th className="py-2.5">Interval</th>
                  <th className="py-2.5">PM2.5</th>
                  <th className="py-2.5">PM10</th>
                  <th className="py-2.5">NO₂</th>
                  <th className="py-2.5">O₃</th>
                  <th className="py-2.5">Conf.</th>
                </tr>
              </thead>
              <tbody>
                {series.map((pt) => (
                  <tr
                    key={pt.timestamp}
                    className={`border-b border-border-beige/50 ${
                      pt.isSpike ? "bg-sand/45" : ""
                    }`}
                  >
                    <td className="py-2 font-mono text-warm-gray">+{pt.horizonHour}h</td>
                    <td className="py-2 font-medium text-charcoal">{pt.label}</td>
                    <td className="py-2">
                      <span className="inline-flex items-center gap-2 font-semibold tabular-nums">
                        {pt.aqi}
                        <AQIBadge value={pt.aqi} size="sm" />
                      </span>
                    </td>
                    <td className="py-2 tabular-nums text-warm-gray">
                      {pt.aqiLower} – {pt.aqiUpper}
                    </td>
                    <td className="py-2 tabular-nums">{pt.pm25}</td>
                    <td className="py-2 tabular-nums">{pt.pm10}</td>
                    <td className="py-2 tabular-nums">{pt.no2}</td>
                    <td className="py-2 tabular-nums">{pt.o3}</td>
                    <td className="py-2 tabular-nums text-warm-gray">
                      {pt.confidencePct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
