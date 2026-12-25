"use client";

import React, { useMemo, useState } from "react";
import { Download } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DataBadge } from "@/components/ui/DataBadge";
import { useAtmosphere } from "@/hooks/useAtmosphere";
import { buildHistoricalSeries } from "@/lib/environmental-data";
import { LOCATIONS } from "@/lib/locations";
import { pearsonCorrelation } from "@/lib/utils";
import type { PollutantKey } from "@/types/atmosiq";

export default function AnalyticsPage() {
  const { locationId, setLocationId, pushToast } = useAtmosphere();
  const [days, setDays] = useState<90 | 180 | 365>(365);
  const [pollutant, setPollutant] = useState<"aqi" | PollutantKey>("aqi");
  const [view, setView] = useState<"daily" | "monthly" | "seasonal">("monthly");

  const records = useMemo(
    () => buildHistoricalSeries(locationId, days),
    [locationId, days]
  );

  const loc = LOCATIONS.find((l) => l.id === locationId) ?? LOCATIONS[0];

  const chartData = useMemo(() => {
    if (view === "daily") {
      return records.slice(-60).map((r) => ({
        label: r.date.slice(5),
        value: r[pollutant],
      }));
    }
    if (view === "monthly") {
      const map = new Map<string, { sum: number; count: number }>();
      records.forEach((r) => {
        const cur = map.get(r.month) ?? { sum: 0, count: 0 };
        cur.sum += r[pollutant];
        cur.count += 1;
        map.set(r.month, cur);
      });
      return Array.from(map.entries()).map(([label, { sum, count }]) => ({
        label,
        value: Number((sum / count).toFixed(1)),
      }));
    }
    const order = ["Winter", "Summer", "Monsoon", "Post-Monsoon"] as const;
    return order.map((season) => {
      const subset = records.filter((r) => r.season === season);
      const avg =
        subset.length > 0
          ? subset.reduce((a, b) => a + b[pollutant], 0) / subset.length
          : 0;
      return { label: season, value: Number(avg.toFixed(1)) };
    });
  }, [records, view, pollutant]);

  const stats = useMemo(() => {
    const vals = records.map((r) => r[pollutant]);
    const avg = vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length);
    const max = Math.max(...vals);
    const min = Math.min(...vals);
    const corrWind = pearsonCorrelation(
      records.map((r) => r.windSpeedKmh),
      records.map((r) => r.pm25)
    );
    const corrRain = pearsonCorrelation(
      records.map((r) => r.rainfallMm),
      records.map((r) => r.pm25)
    );
    return {
      avg: avg.toFixed(1),
      max: max.toFixed(1),
      min: min.toFixed(1),
      corrWind,
      corrRain,
    };
  }, [records, pollutant]);

  const handleExportCSV = () => {
    const headers = [
      "date",
      "season",
      "aqi",
      "pm25",
      "pm10",
      "no2",
      "so2",
      "co",
      "o3",
      "temperatureC",
      "humidityPct",
      "windSpeedKmh",
      "rainfallMm",
    ];
    const rows = records.map((r) =>
      headers.map((h) => String(r[h as keyof typeof r])).join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `atmosiq-history-${locationId}-${days}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast("CSV downloaded", `Exported ${records.length} historical rows.`);
  };

  const peakDays = useMemo(
    () => [...records].sort((a, b) => b.aqi - a.aqi).slice(0, 6),
    [records]
  );

  return (
    <div className="bg-ivory py-10 sm:py-14">
      <div className="mx-auto max-w-[1340px] px-5 sm:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="section-eyebrow">Long-Term Archives</p>
            <h1 className="section-title mt-2">
              Historical Pollution Analytics
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-warm-gray">
              Explore daily, monthly, and seasonal patterns, pollutant trends,
              historical peak episodes, and weather correlations for {loc.name}.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <DataBadge status="reference_demo" customLabel="Verification Archive" />
            <button onClick={handleExportCSV} className="btn-primary py-2.5">
              <Download className="h-4 w-4" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="mb-8 grid gap-4 rounded-editorial border border-border-beige bg-beige/65 p-5 md:grid-cols-4">
          <div>
            <label className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-brown">
              Location
            </label>
            <select
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border-btn bg-cream px-3 py-2 text-xs text-charcoal focus:outline-none"
            >
              {LOCATIONS.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-brown">
              Date Range
            </label>
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value) as 90 | 180 | 365)}
              className="mt-1.5 w-full rounded-xl border border-border-btn bg-cream px-3 py-2 text-xs text-charcoal focus:outline-none"
            >
              <option value={90}>Past 90 Days</option>
              <option value={180}>Past 6 Months</option>
              <option value={365}>Past 12 Months</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-brown">
              Metric / Pollutant
            </label>
            <select
              value={pollutant}
              onChange={(e) => setPollutant(e.target.value as "aqi" | PollutantKey)}
              className="mt-1.5 w-full rounded-xl border border-border-btn bg-cream px-3 py-2 text-xs uppercase text-charcoal focus:outline-none"
            >
              <option value="aqi">AQI (CPCB NAQI)</option>
              <option value="pm25">PM2.5 (µg/m³)</option>
              <option value="pm10">PM10 (µg/m³)</option>
              <option value="no2">NO₂ (µg/m³)</option>
              <option value="so2">SO₂ (µg/m³)</option>
              <option value="co">CO (mg/m³)</option>
              <option value="o3">O₃ (µg/m³)</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-brown">
              Aggregation View
            </label>
            <div className="mt-1.5 inline-flex w-full rounded-xl border border-border-btn bg-cream p-0.5 text-xs">
              {(["daily", "monthly", "seasonal"] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className={`flex-1 rounded-lg py-1.5 capitalize font-medium transition ${
                    view === v
                      ? "bg-taupe text-charcoal"
                      : "text-warm-gray hover:text-dark-brown"
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Summary KPIs */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: `Mean ${pollutant.toUpperCase()}`, val: stats.avg },
            { label: `Peak ${pollutant.toUpperCase()}`, val: stats.max },
            { label: `Lowest ${pollutant.toUpperCase()}`, val: stats.min },
            { label: "Wind–PM2.5 r", val: String(stats.corrWind) },
            { label: "Rain–PM2.5 r", val: String(stats.corrRain) },
          ].map((k) => (
            <div key={k.label} className="editorial-card p-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-warm-gray">
                {k.label}
              </p>
              <p className="mt-2 font-serif text-3xl font-medium tabular-nums text-charcoal">
                {k.val}
              </p>
            </div>
          ))}
        </div>

        {/* Main Trend Chart */}
        <div className="editorial-card p-6 sm:p-8">
          <h2 className="font-serif text-2xl capitalize text-dark-brown">
            {view} {pollutant.toUpperCase()} Trend — {loc.city}
          </h2>
          <p className="mb-6 text-xs text-warm-gray">
            Deterministic verification archive demonstrating full CPCB-coupled
            analytics workflow until ERA5/CPCB archive ingestion is linked.
          </p>
          <div className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              {view === "seasonal" ? (
                <BarChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid stroke="#E5DAC9" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: "#574838", fontSize: 12 }} />
                  <YAxis tick={{ fill: "#82786B", fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#FAF7F0",
                      borderColor: "#DED4C5",
                      borderRadius: "14px",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="value" name={pollutant.toUpperCase()} fill="#8C7863" radius={[10, 10, 0, 0]} />
                </BarChart>
              ) : (
                <AreaChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="histFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#B5A38A" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#FAF7F0" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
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
                  <Area
                    type="monotone"
                    dataKey="value"
                    name={pollutant.toUpperCase()}
                    stroke="#574838"
                    strokeWidth={2.2}
                    fill="url(#histFill)"
                  />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Peak Episodes Table */}
        <section className="mt-10 editorial-card p-6 sm:p-7">
          <h2 className="mb-4 font-serif text-2xl text-dark-brown">
            Historical High-Burden Episodes
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead>
                <tr className="border-b border-border-beige text-[10px] uppercase tracking-[0.15em] text-muted-brown">
                  <th className="py-2.5">Date</th>
                  <th className="py-2.5">Season</th>
                  <th className="py-2.5">AQI</th>
                  <th className="py-2.5">PM2.5</th>
                  <th className="py-2.5">PM10</th>
                  <th className="py-2.5">Temp</th>
                  <th className="py-2.5">Wind</th>
                  <th className="py-2.5">Rain</th>
                </tr>
              </thead>
              <tbody>
                {peakDays.map((r) => (
                  <tr key={r.date} className="border-b border-border-beige/60">
                    <td className="py-2.5 font-medium text-charcoal">{r.date}</td>
                    <td className="py-2.5 text-warm-gray">{r.season}</td>
                    <td className="py-2.5 font-semibold tabular-nums text-charcoal">
                      {r.aqi}
                    </td>
                    <td className="py-2.5 tabular-nums">{r.pm25} µg/m³</td>
                    <td className="py-2.5 tabular-nums">{r.pm10} µg/m³</td>
                    <td className="py-2.5 tabular-nums">{r.temperatureC}°C</td>
                    <td className="py-2.5 tabular-nums">{r.windSpeedKmh} km/h</td>
                    <td className="py-2.5 tabular-nums">{r.rainfallMm} mm</td>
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
