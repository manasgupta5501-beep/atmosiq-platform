"use client";

import React, { useMemo } from "react";
import {
  CloudRain,
  Compass,
  Droplets,
  Gauge,
  Info,
  Layers,
  Sun,
  Thermometer,
  Wind,
} from "lucide-react";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DataBadge } from "@/components/ui/DataBadge";
import { SourceBanner } from "@/components/ui/SourceBanner";
import { useAtmosphere } from "@/hooks/useAtmosphere";
import { pearsonCorrelation } from "@/lib/utils";

export default function WeatherPage() {
  const { snapshot } = useAtmosphere();
  const wx = snapshot.weather;

  const combined = useMemo(
    () => [...snapshot.hourlyObserved24h, ...snapshot.hourlyForecast72h.slice(0, 24)],
    [snapshot]
  );

  // Real computed Pearson correlations between meteorological variables and PM2.5
  const correlations = useMemo(() => {
    const pm = combined.map((d) => d.pm25);
    return [
      { factor: "Wind Speed", r: pearsonCorrelation(combined.map((d) => d.windSpeedKmh), pm) },
      { factor: "PBL Height", r: pearsonCorrelation(combined.map((d) => d.pblHeightM), pm) },
      { factor: "Temperature", r: pearsonCorrelation(combined.map((d) => d.temperatureC), pm) },
      { factor: "Humidity", r: pearsonCorrelation(combined.map((d) => d.humidityPct), pm) },
      { factor: "Solar Rad.", r: pearsonCorrelation(combined.map((d) => d.solarRadiationWm2), pm) },
      { factor: "Pressure", r: pearsonCorrelation(combined.map((d) => d.pressureHpa), pm) },
      { factor: "Rainfall", r: pearsonCorrelation(combined.map((d) => d.rainfallMm), pm) },
    ];
  }, [combined]);

  const scatterWind = useMemo(
    () =>
      combined.map((d) => ({
        wind: d.windSpeedKmh,
        pm25: d.pm25,
        label: d.label,
      })),
    [combined]
  );

  // Simplified vertical temperature profile indicator (derived from PBL height & risk)
  const verticalProfile = useMemo(() => {
    const baseT = wx.temperatureC;
    const inv = wx.inversionDeltaC;
    return [
      { altitude: "0 m", temp: Number(baseT.toFixed(1)) },
      { altitude: "100 m", temp: Number((baseT + inv * 0.55).toFixed(1)) },
      { altitude: "250 m", temp: Number((baseT + inv * 0.95).toFixed(1)) },
      { altitude: "500 m", temp: Number((baseT + inv * 0.4 - 0.8).toFixed(1)) },
      { altitude: "1000 m", temp: Number((baseT - 3.6).toFixed(1)) },
      { altitude: "1500 m", temp: Number((baseT - 6.8).toFixed(1)) },
    ];
  }, [wx]);

  return (
    <div className="bg-ivory py-10 sm:py-14">
      <div className="mx-auto max-w-[1340px] px-5 sm:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="section-eyebrow">Scientific Core</p>
            <h1 className="section-title mt-2">
              Weather–Pollution Coupling Intelligence
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-warm-gray">
              Diagnosing how boundary-layer depth, wind ventilation, humidity,
              thermal inversion risk, solar radiation, and rainfall interact with
              surface aerosols across {snapshot.location.name}.
            </p>
          </div>
          <DataBadge
            status={snapshot.dataStatus === "live" ? "forecast" : "reference_demo"}
            customLabel="Statistical Coupling (Non-WRF-Chem)"
          />
        </div>

        <SourceBanner />

        {/* Transparency Callout */}
        <div className="mb-8 flex items-start gap-3 rounded-2xl border border-sand-accent bg-cream p-4 text-xs leading-relaxed text-dark-brown">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-brown" />
          <p>
            <strong>Scientific Scope Notice:</strong> Observed correlation metrics
            and ML indicators below describe <em>statistical relationships</em> in
            meteorological and air-quality series. They are{" "}
            <strong>not</strong> a fully coupled atmospheric chemistry simulation
            (such as WRF-Chem or GEOS-Chem). The backend interface in{" "}
            <code className="rounded bg-beige px-1.5 py-0.5">
              backend/app/weather/coupling.py
            </code>{" "}
            is structured to ingest coupled model outputs when available.
          </p>
        </div>

        {/* 8 Meteorological Parameters */}
        <div className="mb-10 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
          {[
            { icon: Thermometer, label: "Temp", val: `${wx.temperatureC}°C` },
            { icon: Droplets, label: "Humidity", val: `${wx.humidityPct}%` },
            { icon: Wind, label: "Wind", val: `${wx.windSpeedKmh} km/h` },
            { icon: Compass, label: "Direction", val: wx.windDirectionLabel },
            { icon: Gauge, label: "Pressure", val: `${wx.pressureHpa}` },
            { icon: CloudRain, label: "Rainfall", val: `${wx.rainfallMm} mm` },
            { icon: Layers, label: "PBL Height", val: `${wx.pblHeightM} m` },
            { icon: Sun, label: "Solar Rad.", val: `${wx.solarRadiationWm2}` },
          ].map((item) => (
            <div key={item.label} className="editorial-card p-4 text-center">
              <item.icon className="mx-auto h-4 w-4 text-muted-brown" />
              <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-warm-gray">
                {item.label}
              </p>
              <p className="mt-1 font-serif text-lg font-medium tabular-nums text-charcoal">
                {item.val}
              </p>
            </div>
          ))}
        </div>

        {/* Row 1: Correlation & PBL vs PM2.5 */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="editorial-card p-6 sm:p-7 lg:col-span-5">
            <p className="section-eyebrow">A. Statistical Association</p>
            <h2 className="mt-1 font-serif text-2xl text-dark-brown">
              Weather–PM2.5 Correlation (r)
            </h2>
            <p className="mb-5 text-xs text-warm-gray">
              Pearson correlation computed live over the 48-hour combined window
              (negative r indicates dispersion/scavenging).
            </p>
            <div className="h-[290px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={correlations}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 16, bottom: 4 }}
                >
                  <CartesianGrid stroke="#E5DAC9" strokeDasharray="3 3" horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[-1, 1]}
                    tick={{ fill: "#82786B", fontSize: 10 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="factor"
                    tick={{ fill: "#574838", fontSize: 11 }}
                    width={78}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#FAF7F0",
                      borderColor: "#DED4C5",
                      borderRadius: "14px",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="r" name="Pearson r" radius={[6, 6, 6, 6]}>
                    {correlations.map((c) => (
                      <Cell
                        key={c.factor}
                        fill={c.r > 0 ? "#8C7863" : "#D6C5AC"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="editorial-card p-6 sm:p-7 lg:col-span-7">
            <p className="section-eyebrow">D. Boundary Layer Dynamics</p>
            <h2 className="mt-1 font-serif text-2xl text-dark-brown">
              PBL Height vs. PM2.5 Concentration
            </h2>
            <p className="mb-5 text-xs text-warm-gray">
              Observe how nocturnal compression of the planetary boundary layer
              typically coincides with elevated surface PM2.5.
            </p>
            <div className="h-[290px]">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={combined.slice(0, 36)}
                  margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                >
                  <CartesianGrid stroke="#E5DAC9" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: "#82786B", fontSize: 10 }}
                    interval={5}
                  />
                  <YAxis
                    yAxisId="left"
                    tick={{ fill: "#574838", fontSize: 10 }}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tick={{ fill: "#82786B", fontSize: 10 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#FAF7F0",
                      borderColor: "#DED4C5",
                      borderRadius: "14px",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    yAxisId="right"
                    type="monotone"
                    dataKey="pblHeightM"
                    name="PBL Height (m)"
                    stroke="#B5A38A"
                    fill="#E5DAC9"
                    fillOpacity={0.55}
                  />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="pm25"
                    name="PM2.5 (µg/m³)"
                    stroke="#574838"
                    strokeWidth={2.3}
                    dot={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Row 2: Inversion Detection + Wind Pollution Analysis */}
        <div id="inversion" className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="editorial-card p-6 sm:p-7 lg:col-span-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="section-eyebrow">B. Vertical Stratification</p>
                <h2 className="mt-1 font-serif text-2xl text-dark-brown">
                  Temperature Inversion Indicator
                </h2>
              </div>
              <span className="rounded-full border border-border-btn bg-sand/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-dark-brown">
                Risk: {wx.inversionRisk}
              </span>
            </div>
            <p className="mt-2 mb-5 text-xs leading-relaxed text-warm-gray">
              Illustrative near-surface temperature lapse indicator derived from
              PBL height and wind stagnation. Connect ERA5 / radiosonde vertical
              pressure-level profiles in the backend for measured ΔT/Δz inversions.
            </p>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={verticalProfile}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                >
                  <CartesianGrid stroke="#E5DAC9" strokeDasharray="3 3" horizontal={false} />
                  <XAxis
                    type="number"
                    domain={["dataMin - 2", "dataMax + 2"]}
                    tick={{ fill: "#82786B", fontSize: 10 }}
                    unit="°C"
                  />
                  <YAxis
                    type="category"
                    dataKey="altitude"
                    tick={{ fill: "#574838", fontSize: 11 }}
                    width={62}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#FAF7F0",
                      borderColor: "#DED4C5",
                      borderRadius: "14px",
                      fontSize: "12px",
                    }}
                  />
                  <Bar
                    dataKey="temp"
                    name="Estimated Temp (°C)"
                    fill="#B5A38A"
                    radius={[0, 8, 8, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="editorial-card p-6 sm:p-7 lg:col-span-6">
            <p className="section-eyebrow">C. Horizontal Dispersion</p>
            <h2 className="mt-1 font-serif text-2xl text-dark-brown">
              Wind Speed vs. PM2.5 Scatter
            </h2>
            <p className="mt-2 mb-5 text-xs leading-relaxed text-warm-gray">
              Stronger winds typically break up surface accumulation zones; calm
              conditions (&lt;8 km/h) correspond with tighter urban aerosol retention.
            </p>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
                  <CartesianGrid stroke="#E5DAC9" strokeDasharray="3 3" />
                  <XAxis
                    type="number"
                    dataKey="wind"
                    name="Wind Speed"
                    unit=" km/h"
                    tick={{ fill: "#82786B", fontSize: 10 }}
                  />
                  <YAxis
                    type="number"
                    dataKey="pm25"
                    name="PM2.5"
                    unit=" µg/m³"
                    tick={{ fill: "#82786B", fontSize: 10 }}
                  />
                  <Tooltip
                    cursor={{ strokeDasharray: "3 3" }}
                    contentStyle={{
                      backgroundColor: "#FAF7F0",
                      borderColor: "#DED4C5",
                      borderRadius: "14px",
                      fontSize: "12px",
                    }}
                  />
                  <Scatter
                    name="Hourly Observations"
                    data={scatterWind}
                    fill="#574838"
                    fillOpacity={0.7}
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Row 3: Rainfall Impact & Plain-Language Insights */}
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          <div className="editorial-card p-6">
            <p className="section-eyebrow">E. Wet Deposition</p>
            <h3 className="mt-2 font-serif text-xl text-dark-brown">
              Rainfall Scavenging Impact
            </h3>
            <p className="mt-3 text-xs leading-relaxed text-warm-gray">
              Current precipitation is{" "}
              <strong className="text-charcoal">{wx.rainfallMm} mm</strong>. Rain
              droplets capture suspended coarse dust (PM10) rapidly and gradually
              reduce PM2.5 through below-cloud washout. Under dry conditions,
              re-suspension remains persistent.
            </p>
          </div>
          <div className="editorial-card p-6">
            <p className="section-eyebrow">F. Photochemistry</p>
            <h3 className="mt-2 font-serif text-xl text-dark-brown">
              Solar Radiation & Ozone
            </h3>
            <p className="mt-3 text-xs leading-relaxed text-warm-gray">
              Shortwave irradiance is currently{" "}
              <strong className="text-charcoal">{wx.solarRadiationWm2} W/m²</strong>.
              Strong midday sunshine heats the surface—deepening the PBL to help
              disperse PM2.5—while simultaneously accelerating photochemical ozone
              (O₃) formation from NOₓ and VOCs.
            </p>
          </div>
          <div className="editorial-card p-6">
            <p className="section-eyebrow">Plain-Language Summary</p>
            <h3 className="mt-2 font-serif text-xl text-dark-brown">
              Current Atmospheric Regime
            </h3>
            <p className="mt-3 text-xs leading-relaxed text-warm-gray">
              {wx.inversionRisk === "High"
                ? `Stabilized, low-ventilation air mass over ${snapshot.location.city}. Shallow mixing height (${wx.pblHeightM} m) and soft winds (${wx.windSpeedKmh} km/h) keep local emissions close to ground level.`
                : wx.inversionRisk === "Moderate"
                ? `Transitional mixing layer over ${snapshot.location.city}. Moderate afternoon dispersion alternates with evening stagnation risk.`
                : `Active atmospheric ventilation over ${snapshot.location.city}. Winds (${wx.windSpeedKmh} km/h) and vertical depth (${wx.pblHeightM} m) aid dilution of urban emissions.`}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
