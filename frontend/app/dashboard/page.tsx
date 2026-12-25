"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CloudRain,
  Compass,
  Droplets,
  Gauge,
  Minus,
  ShieldCheck,
  Sun,
  Thermometer,
  Wind,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AQIBadge } from "@/components/ui/AQIBadge";
import { DataBadge } from "@/components/ui/DataBadge";
import { SkeletonCard } from "@/components/ui/SkeletonCard";
import { SourceBanner } from "@/components/ui/SourceBanner";
import { useAtmosphere } from "@/hooks/useAtmosphere";
import { getAQIStyle } from "@/lib/aqi";
import { getAllStationsSummary } from "@/lib/environmental-data";
import { LOCATIONS } from "@/lib/locations";

export default function DashboardPage() {
  const { snapshot, isLoading, locationId, setLocationId } = useAtmosphere();
  const [chartMetric, setChartMetric] = useState<"aqi" | "pm25" | "pm10">("aqi");

  const stationGrid = useMemo(() => getAllStationsSummary(), []);
  const aqiStyle = getAQIStyle(snapshot.aqi);

  const subIndexChart = snapshot.pollutants.map((p) => ({
    name: p.formula,
    subIndex: p.subIndex ?? 0,
    category: p.category,
    color: getAQIStyle(p.category).color,
  }));

  const comparisonData = stationGrid.slice(0, 6).map((s) => ({
    city: s.location.city,
    aqi: s.location.id === snapshot.location.id ? snapshot.aqi : s.aqi,
    pm25:
      s.location.id === snapshot.location.id
        ? snapshot.pollutants.find((p) => p.key === "pm25")?.value ?? s.pm25
        : s.pm25,
  }));

  return (
    <div className="bg-ivory py-10 sm:py-14">
      <div className="mx-auto max-w-[1340px] px-5 sm:px-8">
        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="section-eyebrow">Live Environmental Telemetry</p>
            <h1 className="section-title mt-2">
              Air Quality Dashboard — {snapshot.location.city}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-warm-gray">
              {snapshot.location.description}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="rounded-full border border-border-btn bg-cream px-4 py-2.5 text-sm font-medium text-dark-brown focus:outline-none"
            >
              {LOCATIONS.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name} ({loc.stationCode})
                </option>
              ))}
            </select>
            <Link href="/forecast" className="btn-primary py-2.5">
              72h Forecast
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <SourceBanner />

        {isLoading ? (
          <div className="grid gap-6 md:grid-cols-3">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : (
          <>
            {/* Top KPI Summary Strip */}
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Primary AQI Hero Card */}
              <div className="editorial-card flex flex-col justify-between p-7 lg:col-span-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="section-eyebrow">CPCB National Air Quality Index</p>
                    <p className="mt-1 text-xs text-warm-gray">
                      Dominant Pollutant:{" "}
                      <strong className="text-charcoal">
                        {snapshot.dominantPollutant}
                      </strong>
                    </p>
                  </div>
                  <AQIBadge value={snapshot.aqi} size="lg" />
                </div>

                <div className="my-6 flex items-baseline gap-4">
                  <span className="font-serif text-7xl font-medium tabular-nums leading-none text-charcoal">
                    {snapshot.aqi}
                  </span>
                  <div className="pb-1">
                    <p className="text-sm font-medium text-dark-brown">
                      {aqiStyle.range} scale band
                    </p>
                    <p className="text-xs text-warm-gray">
                      {snapshot.isPartialIndex
                        ? "Partial sub-index (<3 pollutants)"
                        : "Official multi-pollutant max sub-index"}
                    </p>
                  </div>
                </div>

                {/* Official AQI Scale Bar */}
                <div>
                  <div className="grid h-2 grid-cols-6 overflow-hidden rounded-full">
                    <div style={{ backgroundColor: "#2E7D32" }} />
                    <div style={{ backgroundColor: "#7CB342" }} />
                    <div style={{ backgroundColor: "#C99A00" }} />
                    <div style={{ backgroundColor: "#D86C1F" }} />
                    <div style={{ backgroundColor: "#C62828" }} />
                    <div style={{ backgroundColor: "#7A1216" }} />
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-warm-gray">
                    {aqiStyle.shortGuidance}
                  </p>
                </div>
              </div>

              {/* Atmospheric Intelligence Score */}
              <div className="editorial-card flex flex-col justify-between bg-sand/40 p-7 lg:col-span-4">
                <div>
                  <p className="section-eyebrow">Composite Diagnostic</p>
                  <h2 className="mt-2 font-serif text-2xl text-dark-brown">
                    Atmospheric Intelligence Score
                  </h2>
                  <div className="mt-5 flex items-baseline gap-2">
                    <span className="font-serif text-5xl font-medium tabular-nums text-charcoal">
                      {snapshot.intelligenceScore}
                    </span>
                    <span className="text-sm text-warm-gray">/ 100</span>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-cream">
                    <div
                      className="h-full rounded-full bg-dark-brown transition-all"
                      style={{ width: `${snapshot.intelligenceScore}%` }}
                    />
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-warm-gray">
                    Summarizes air-quality severity combined with ventilation
                    potential (wind speed, PBL depth, and wet deposition). Higher
                    scores indicate cleaner, better-ventilated conditions.
                  </p>
                </div>

                <div className="mt-5 border-t border-border-beige pt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-dark-brown">
                      <ShieldCheck className="h-4 w-4 text-muted-brown" />
                      Data Reliability Score
                    </span>
                    <strong className="tabular-nums text-charcoal">
                      {snapshot.reliabilityScore}%
                    </strong>
                  </div>
                </div>
              </div>

              {/* Tomorrow Preview */}
              <div className="editorial-card flex flex-col justify-between p-7 lg:col-span-3">
                <div>
                  <p className="section-eyebrow">Pollution Tomorrow</p>
                  <h2 className="mt-2 font-serif text-2xl text-dark-brown">
                    24h Preview
                  </h2>
                  <div className="mt-5 flex items-baseline justify-between">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-warm-gray">
                        Avg AQI
                      </p>
                      <p className="font-serif text-4xl tabular-nums text-charcoal">
                        {snapshot.tomorrowPreview.avgAqi}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] uppercase tracking-wider text-warm-gray">
                        Peak
                      </p>
                      <p className="font-serif text-2xl tabular-nums text-dark-brown">
                        {snapshot.tomorrowPreview.peakAqi}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-warm-gray">
                    {snapshot.tomorrowPreview.summary}
                  </p>
                </div>
                <Link
                  href="/health"
                  className="mt-5 inline-flex items-center gap-1 text-xs font-medium text-dark-brown hover:text-charcoal"
                >
                  Check best outdoor window
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* 6 Pollutant Cards */}
            <section className="mt-10">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-serif text-2xl text-dark-brown">
                  Criteria Pollutant Readings
                </h2>
                <span className="text-xs text-warm-gray">
                  Compared against 3 hours prior & CPCB 24h / 8h benchmarks
                </span>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                {snapshot.pollutants.map((p) => {
                  const pctOfLimit = Math.min(100, Math.round((p.value / p.limit24h) * 100));
                  const pStyle = getAQIStyle(p.category);
                  return (
                    <div key={p.key} className="editorial-card p-5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-serif text-xl font-medium text-dark-brown">
                          {p.formula}
                        </span>
                        <span
                          className="inline-flex h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: pStyle.color }}
                          title={`Sub-index category: ${p.category}`}
                        />
                      </div>
                      <p className="mt-0.5 text-[11px] text-warm-gray">{p.label}</p>
                      <div className="mt-4 flex items-baseline gap-1.5">
                        <span className="font-serif text-3xl font-medium tabular-nums text-charcoal">
                          {p.value}
                        </span>
                        <span className="text-[11px] text-warm-gray">{p.unit}</span>
                      </div>
                      <div className="mt-3 flex items-center justify-between text-[11px]">
                        <span className="inline-flex items-center gap-0.5 font-medium text-dark-brown">
                          {p.trend === "up" && (
                            <ArrowUpRight className="h-3.5 w-3.5 text-muted-brown" />
                          )}
                          {p.trend === "down" && (
                            <ArrowDownRight className="h-3.5 w-3.5 text-muted-brown" />
                          )}
                          {p.trend === "stable" && (
                            <Minus className="h-3.5 w-3.5 text-warm-gray" />
                          )}
                          {p.changePct > 0 ? `+${p.changePct}%` : `${p.changePct}%`}
                        </span>
                        <span className="text-warm-gray">
                          prev {p.previousValue}
                        </span>
                      </div>
                      <div className="mt-3">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-beige">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${pctOfLimit}%`,
                              backgroundColor: pStyle.color,
                            }}
                          />
                        </div>
                        <p className="mt-1.5 flex justify-between text-[10px] text-warm-gray">
                          <span>{p.category}</span>
                          <span>Limit {p.limit24h}</span>
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* A. Weather Strip */}
            <section className="mt-10 rounded-editorial border border-border-beige bg-beige/65 p-6 sm:p-7">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="section-eyebrow">Meteorological Context</p>
                  <h2 className="mt-1 font-serif text-2xl text-dark-brown">
                    Current Atmospheric Conditions
                  </h2>
                </div>
                <Link
                  href="/weather"
                  className="text-xs font-medium text-dark-brown hover:text-charcoal"
                >
                  Open Weather-Pollution Coupling →
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  {
                    icon: Thermometer,
                    label: "Temperature",
                    val: `${snapshot.weather.temperatureC}°C`,
                    sub: `Feels ${snapshot.weather.feelsLikeC}°C`,
                  },
                  {
                    icon: Droplets,
                    label: "Humidity",
                    val: `${snapshot.weather.humidityPct}%`,
                    sub: snapshot.weather.humidityPct > 70 ? "High aerosol growth" : "Moderate",
                  },
                  {
                    icon: Wind,
                    label: "Wind Speed",
                    val: `${snapshot.weather.windSpeedKmh} km/h`,
                    sub: snapshot.weather.windSpeedKmh < 8 ? "Stagnant" : "Ventilating",
                  },
                  {
                    icon: Compass,
                    label: "Wind Direction",
                    val: snapshot.weather.windDirectionLabel,
                    sub: `${snapshot.weather.windDirectionDeg}° azimuth`,
                  },
                  {
                    icon: Gauge,
                    label: "Pressure",
                    val: `${snapshot.weather.pressureHpa} hPa`,
                    sub: `PBL ${snapshot.weather.pblHeightM} m`,
                  },
                  {
                    icon: snapshot.weather.rainfallMm > 0 ? CloudRain : Sun,
                    label: "Rainfall",
                    val: `${snapshot.weather.rainfallMm} mm`,
                    sub: `Solar ${snapshot.weather.solarRadiationWm2} W/m²`,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-border-beige bg-cream p-4"
                  >
                    <div className="flex items-center gap-1.5 text-[11px] text-warm-gray">
                      <item.icon className="h-3.5 w-3.5 text-muted-brown" />
                      {item.label}
                    </div>
                    <p className="mt-2 font-serif text-xl font-medium tabular-nums text-charcoal">
                      {item.val}
                    </p>
                    <p className="mt-0.5 text-[10px] text-warm-gray">{item.sub}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* B & C. Charts Row */}
            <section className="mt-10 grid gap-6 lg:grid-cols-12">
              {/* 24-Hour Air Quality Trend */}
              <div className="editorial-card p-6 sm:p-7 lg:col-span-7">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-2xl text-dark-brown">
                      24-Hour Air Quality Trend
                    </h2>
                    <p className="text-xs text-warm-gray">
                      Hourly progression across the past 24 hours
                    </p>
                  </div>
                  <div className="inline-flex rounded-full border border-border-btn bg-ivory p-0.5 text-xs">
                    {(["aqi", "pm25", "pm10"] as const).map((m) => (
                      <button
                        key={m}
                        onClick={() => setChartMetric(m)}
                        className={`rounded-full px-3 py-1 font-medium uppercase transition ${
                          chartMetric === m
                            ? "bg-taupe text-charcoal"
                            : "text-warm-gray hover:text-dark-brown"
                        }`}
                      >
                        {m === "pm25" ? "PM2.5" : m === "pm10" ? "PM10" : "AQI"}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="h-[290px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={snapshot.hourlyObserved24h}
                      margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="dashArea" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#B5A38A" stopOpacity={0.45} />
                          <stop offset="95%" stopColor="#FAF7F0" stopOpacity={0.04} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="#E5DAC9" strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fill: "#82786B", fontSize: 10 }}
                        axisLine={{ stroke: "#DED4C5" }}
                        tickLine={false}
                        interval={3}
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
                          color: "#302B25",
                          fontSize: "12px",
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey={chartMetric}
                        name={chartMetric.toUpperCase()}
                        stroke="#574838"
                        strokeWidth={2.2}
                        fill="url(#dashArea)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Pollutant Sub-Index Comparison */}
              <div className="editorial-card p-6 sm:p-7 lg:col-span-5">
                <h2 className="font-serif text-2xl text-dark-brown">
                  Sub-Index Comparison
                </h2>
                <p className="mb-5 text-xs text-warm-gray">
                  Official CPCB pollutant sub-indices (max defines NAQI)
                </p>
                <div className="h-[290px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={subIndexChart}
                      margin={{ top: 10, right: 8, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid stroke="#E5DAC9" strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{ fill: "#574838", fontSize: 11 }}
                        axisLine={{ stroke: "#DED4C5" }}
                        tickLine={false}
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
                      <Bar dataKey="subIndex" name="Sub-Index" radius={[8, 8, 0, 0]}>
                        {subIndexChart.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} fillOpacity={0.82} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </section>

            {/* Why Is My Air Bad? + Multi-Location Comparison */}
            <section className="mt-10 grid gap-6 lg:grid-cols-12">
              <div className="editorial-card p-6 sm:p-7 lg:col-span-5">
                <p className="section-eyebrow">Explainable Diagnostics</p>
                <h2 className="mt-1 font-serif text-2xl text-dark-brown">
                  Why Is My Air {snapshot.category}?
                </h2>
                <div className="mt-5 space-y-4">
                  {snapshot.drivers.map((d) => (
                    <div
                      key={d.factor}
                      className="rounded-2xl border border-border-beige bg-ivory p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-charcoal">
                          {d.factor}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                            d.impact === "Worsening"
                              ? "bg-sand text-dark-brown"
                              : d.impact === "Improving"
                              ? "bg-beige text-dark-brown"
                              : "bg-cream text-warm-gray"
                          }`}
                        >
                          {d.impact}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-warm-gray">
                        {d.explanation}
                      </p>
                      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-beige">
                        <div
                          className="h-full rounded-full bg-muted-brown"
                          style={{ width: `${d.magnitude}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="editorial-card p-6 sm:p-7 lg:col-span-7">
                <p className="section-eyebrow">Regional Network</p>
                <h2 className="mt-1 font-serif text-2xl text-dark-brown">
                  Multiple Location Comparison
                </h2>
                <p className="mb-4 text-xs text-warm-gray">
                  Reference cross-city comparison (click any row to switch active city)
                </p>
                <div className="h-[230px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={comparisonData}
                      margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid stroke="#E5DAC9" strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="city"
                        tick={{ fill: "#574838", fontSize: 11 }}
                        axisLine={{ stroke: "#DED4C5" }}
                        tickLine={false}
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
                      <Legend wrapperStyle={{ fontSize: "11px" }} />
                      <Bar dataKey="aqi" name="AQI" fill="#8C7863" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="pm25" name="PM2.5" fill="#D6C5AC" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[520px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-border-beige text-[10px] uppercase tracking-[0.14em] text-muted-brown">
                        <th className="py-2">City</th>
                        <th className="py-2">AQI</th>
                        <th className="py-2">Category</th>
                        <th className="py-2">PM2.5</th>
                        <th className="py-2">Wind</th>
                        <th className="py-2">24h Fcst</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stationGrid.slice(0, 6).map((s) => (
                        <tr
                          key={s.location.id}
                          onClick={() => setLocationId(s.location.id)}
                          className={`cursor-pointer border-b border-border-beige/60 transition hover:bg-beige/50 ${
                            s.location.id === locationId ? "bg-beige/70" : ""
                          }`}
                        >
                          <td className="py-2.5 font-medium text-charcoal">
                            {s.location.name}
                          </td>
                          <td className="py-2.5 font-semibold tabular-nums text-charcoal">
                            {s.aqi}
                          </td>
                          <td className="py-2.5">
                            <AQIBadge value={s.aqi} size="sm" />
                          </td>
                          <td className="py-2.5 tabular-nums text-warm-gray">
                            {s.pm25} µg/m³
                          </td>
                          <td className="py-2.5 tabular-nums text-warm-gray">
                            {s.windSpeedKmh} km/h
                          </td>
                          <td className="py-2.5 tabular-nums text-dark-brown">
                            {s.forecast24}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            {/* E. Data Quality & Source Availability */}
            <section className="mt-10 rounded-editorial border border-border-beige bg-beige/60 p-6 sm:p-7">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="section-eyebrow">Data Fusion Transparency</p>
                  <h2 className="mt-1 font-serif text-2xl text-dark-brown">
                    Source Availability & Provenance
                  </h2>
                </div>
                <p className="max-w-lg text-xs text-warm-gray">
                  {snapshot.disclaimer}
                </p>
              </div>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {snapshot.sources.map((src) => (
                  <div
                    key={src.id}
                    className="rounded-2xl border border-border-beige bg-cream p-5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-charcoal">
                          {src.name}
                        </p>
                        <p className="text-[11px] text-warm-gray">{src.role}</p>
                      </div>
                      <DataBadge status={src.status} />
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-warm-gray">
                      {src.note}
                    </p>
                    <div className="mt-3 flex items-center justify-between border-t border-border-beige pt-2.5 text-[10px] uppercase tracking-wider text-muted-brown">
                      <span>{src.latencyLabel}</span>
                      <span>Coverage {src.coveragePct}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
