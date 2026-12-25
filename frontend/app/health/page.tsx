"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  Bell,
  Clock,
  Download,
  HeartPulse,
  Info,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { AQIBadge } from "@/components/ui/AQIBadge";
import { SourceBanner } from "@/components/ui/SourceBanner";
import { useAtmosphere } from "@/hooks/useAtmosphere";
import {
  estimateOutdoorExposure,
  generateHealthAdvisory,
  SENSITIVITY_PROFILES,
} from "@/lib/health";
import type { SensitivityGroup } from "@/types/atmosiq";

export default function HealthPage() {
  const { snapshot, pushToast } = useAtmosphere();
  const [profile, setProfile] = useState<SensitivityGroup>("general");
  const [durationMin, setDurationMin] = useState(45);
  const [activityLevel, setActivityLevel] = useState<
    "rest" | "walking" | "moderate" | "vigorous"
  >("walking");

  const pm25 = snapshot.pollutants.find((p) => p.key === "pm25")?.value ?? 0;
  const pm10 = snapshot.pollutants.find((p) => p.key === "pm10")?.value ?? 0;

  const advisory = useMemo(
    () =>
      generateHealthAdvisory(
        snapshot.aqi,
        pm25,
        pm10,
        snapshot.hourlyForecast72h,
        profile
      ),
    [snapshot, pm25, pm10, profile]
  );

  const exposure = useMemo(
    () => estimateOutdoorExposure(pm25, durationMin, activityLevel),
    [pm25, durationMin, activityLevel]
  );

  const handleDownloadReport = () => {
    const profObj = SENSITIVITY_PROFILES.find((p) => p.id === profile);
    const report = [
      `ATMOSIQ — Environmental Intelligence Report`,
      `Generated: ${new Date().toISOString()}`,
      `Location: ${snapshot.location.name} (${snapshot.location.stationCode})`,
      `Data Mode: ${snapshot.dataStatusLabel}`,
      ``,
      `1. AIR QUALITY SUMMARY`,
      `   Current CPCB NAQI: ${snapshot.aqi} (${snapshot.category})`,
      `   Dominant Pollutant: ${snapshot.dominantPollutant}`,
      `   PM2.5: ${pm25} µg/m³ | PM10: ${pm10} µg/m³`,
      `   Atmospheric Intelligence Score: ${snapshot.intelligenceScore}/100`,
      ``,
      `2. METEOROLOGY`,
      `   Temp: ${snapshot.weather.temperatureC}°C | RH: ${snapshot.weather.humidityPct}%`,
      `   Wind: ${snapshot.weather.windSpeedKmh} km/h (${snapshot.weather.windDirectionLabel})`,
      `   PBL Height: ${snapshot.weather.pblHeightM} m | Inversion Risk: ${snapshot.weather.inversionRisk}`,
      ``,
      `3. PERSONALIZED PRECAUTIONS (${profObj?.label ?? profile})`,
      `   Risk Tier: ${advisory.riskTier}`,
      `   ${advisory.headline}`,
      ...advisory.precautions.map((p) => `   - ${p}`),
      ``,
      `4. BETTER OUTDOOR WINDOW`,
      advisory.betterWindow
        ? `   ${advisory.betterWindow.startLabel} to ${advisory.betterWindow.endLabel} (Avg AQI ~${advisory.betterWindow.avgAqi}, PM2.5 ~${advisory.betterWindow.avgPm25} µg/m³)`
        : `   Insufficient forecast window available.`,
      ``,
      `5. ILLUSTRATIVE EXPOSURE ESTIMATE (Non-Diagnostic)`,
      `   ${durationMin} min (${activityLevel}): ~${exposure.inhaledDoseUg} µg inhaled PM2.5`,
      `   ${exposure.note}`,
    ].join("\n");

    const blob = new Blob([report], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `atmosiq-report-${snapshot.location.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast("Report exported", `Saved atmosiq-report-${snapshot.location.id}.txt`);
  };

  return (
    <div className="bg-ivory py-10 sm:py-14">
      <div className="mx-auto max-w-[1340px] px-5 sm:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="section-eyebrow">Smart Precaution Planner</p>
            <h1 className="section-title mt-2">
              Health & Safety Center
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-warm-gray">
              Public-health guidance tailored to your sensitivity profile,
              forecast-aware outdoor scheduling, smart notifications, and an
              illustrative exposure estimator for {snapshot.location.name}.
            </p>
          </div>
          <button onClick={handleDownloadReport} className="btn-primary py-2.5">
            <Download className="h-4 w-4" />
            Export AI Report
          </button>
        </div>

        <SourceBanner />

        {/* Sensitivity Profile Selector */}
        <section className="mb-8 rounded-editorial border border-border-beige bg-beige/65 p-5 sm:p-6">
          <p className="section-eyebrow mb-3">Select Sensitivity Category</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {SENSITIVITY_PROFILES.map((p) => {
              const active = p.id === profile;
              return (
                <button
                  key={p.id}
                  onClick={() => setProfile(p.id)}
                  className={`rounded-2xl border p-3.5 text-left transition ${
                    active
                      ? "border-dark-brown bg-cream shadow-warm-sm"
                      : "border-border-beige bg-ivory hover:border-taupe"
                  }`}
                >
                  <p className="text-xs font-semibold text-charcoal">{p.label}</p>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-warm-gray">
                    {p.description}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Top Advisory Card + Better Outdoor Window */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="editorial-card p-6 sm:p-8 lg:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <HeartPulse className="h-4 w-4 text-muted-brown" />
                  <p className="section-eyebrow">A. Personalized Precautions</p>
                </div>
                <h2 className="mt-2 font-serif text-3xl text-dark-brown">
                  Risk Tier: {advisory.riskTier}
                </h2>
              </div>
              <AQIBadge value={snapshot.aqi} size="lg" />
            </div>
            <p className="mt-3 text-sm leading-relaxed text-charcoal">
              {advisory.headline}
            </p>

            <ul className="mt-6 space-y-3">
              {advisory.precautions.map((rec) => (
                <li
                  key={rec}
                  className="flex items-start gap-3 rounded-2xl border border-border-beige bg-ivory p-4 text-xs leading-relaxed text-dark-brown"
                >
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-muted-brown" />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-6 lg:col-span-5">
            {/* Better Outdoor Window */}
            <div className="editorial-card bg-sand/40 p-6 sm:p-7">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-brown" />
                <p className="section-eyebrow">D. Better Outdoor Window</p>
              </div>
              {advisory.betterWindow ? (
                <>
                  <h2 className="mt-2 font-serif text-3xl text-dark-brown">
                    {advisory.betterWindow.startLabel} –{" "}
                    {advisory.betterWindow.endLabel}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-warm-gray">
                    {advisory.betterWindow.explanation}
                  </p>
                  <div className="mt-5 grid grid-cols-3 gap-2.5">
                    <div className="rounded-xl border border-border-beige bg-cream p-3 text-center">
                      <p className="text-[10px] uppercase text-warm-gray">Avg AQI</p>
                      <p className="mt-1 font-serif text-xl text-charcoal">
                        {advisory.betterWindow.avgAqi}
                      </p>
                    </div>
                    <div className="rounded-xl border border-border-beige bg-cream p-3 text-center">
                      <p className="text-[10px] uppercase text-warm-gray">PM2.5</p>
                      <p className="mt-1 font-serif text-xl text-charcoal">
                        {advisory.betterWindow.avgPm25}
                      </p>
                    </div>
                    <div className="rounded-xl border border-border-beige bg-cream p-3 text-center">
                      <p className="text-[10px] uppercase text-warm-gray">Cleaner By</p>
                      <p className="mt-1 font-serif text-xl text-dark-brown">
                        −{advisory.betterWindow.deltaVsWorst}
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <p className="mt-3 text-xs text-warm-gray">
                  Forecast horizon required to evaluate cleaner outdoor windows.
                </p>
              )}
            </div>

            {/* Smart Notifications */}
            <div className="editorial-card p-6 sm:p-7">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-muted-brown" />
                <p className="section-eyebrow">F. Smart Alerts</p>
              </div>
              <div className="mt-4 space-y-3">
                {advisory.notifications.map((n) => (
                  <div
                    key={n.title}
                    className="rounded-2xl border border-border-beige bg-ivory p-3.5"
                  >
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="h-3.5 w-3.5 text-muted-brown" />
                      <p className="text-xs font-semibold text-charcoal">
                        {n.title}
                      </p>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-warm-gray">
                      {n.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* C. Outdoor Activity Recommendations */}
        <section className="mt-10 editorial-card p-6 sm:p-8">
          <div className="mb-5 flex items-center gap-2">
            <Activity className="h-4 w-4 text-muted-brown" />
            <h2 className="font-serif text-2xl text-dark-brown">
              Outdoor Activity Guidance Matrix
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {advisory.activities.map((a) => (
              <div
                key={a.activity}
                className="flex flex-col justify-between rounded-2xl border border-border-beige bg-ivory p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-serif text-lg text-dark-brown">
                      {a.activity}
                    </h3>
                  </div>
                  <span
                    className={`mt-2 inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                      a.status === "Recommended"
                        ? "border-border-btn bg-cream text-charcoal"
                        : a.status === "Modify"
                        ? "border-muted-brown/40 bg-sand text-dark-brown"
                        : "border-dark-brown/40 bg-beige text-charcoal"
                    }`}
                  >
                    {a.status}
                  </span>
                  <p className="mt-3 text-xs leading-relaxed text-warm-gray">
                    {a.note}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* G. Exposure Estimator */}
        <section className="mt-10 editorial-card p-6 sm:p-8">
          <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="section-eyebrow">G. Personal Exposure Estimator</p>
              <h2 className="mt-1 font-serif text-2xl text-dark-brown">
                Outdoor Particulate Dose Reference
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border-btn bg-beige px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-dark-brown">
              <Info className="h-3.5 w-3.5" />
              Informational Only · Not Medical Diagnosis
            </span>
          </div>

          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <div>
                <div className="mb-2 flex justify-between text-xs">
                  <span className="font-medium text-charcoal">
                    Outdoor Duration
                  </span>
                  <span className="font-mono text-dark-brown">
                    {durationMin} minutes
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={240}
                  step={5}
                  value={durationMin}
                  onChange={(e) => setDurationMin(Number(e.target.value))}
                  className="h-2 w-full cursor-pointer appearance-none rounded-full bg-sand accent-[#574838]"
                />
              </div>

              <div>
                <p className="mb-2 text-xs font-medium text-charcoal">
                  Activity Intensity (Ventilation Rate)
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(["rest", "walking", "moderate", "vigorous"] as const).map(
                    (lvl) => (
                      <button
                        key={lvl}
                        onClick={() => setActivityLevel(lvl)}
                        className={`rounded-full border px-3 py-2 text-xs font-medium capitalize transition ${
                          activityLevel === lvl
                            ? "border-taupe bg-sand text-charcoal"
                            : "border-border-beige bg-ivory text-warm-gray hover:text-dark-brown"
                        }`}
                      >
                        {lvl}
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-6">
              <div className="rounded-2xl border border-border-beige bg-ivory p-5">
                <p className="text-[10px] uppercase tracking-wider text-warm-gray">
                  Est. Inhaled PM2.5
                </p>
                <p className="mt-2 font-serif text-3xl tabular-nums text-charcoal">
                  {exposure.inhaledDoseUg} <span className="font-sans text-xs text-warm-gray">µg</span>
                </p>
                <p className="mt-1 text-[10px] text-warm-gray">
                  At {exposure.ventilationLMin} L/min ventilation
                </p>
              </div>
              <div className="rounded-2xl border border-border-beige bg-ivory p-5">
                <p className="text-[10px] uppercase tracking-wider text-warm-gray">
                  vs WHO 24h Guideline
                </p>
                <p className="mt-2 font-serif text-3xl tabular-nums text-charcoal">
                  {exposure.whoRatio}×
                </p>
                <p className="mt-1 text-[10px] text-warm-gray">
                  WHO 24h ref: 15 µg/m³
                </p>
              </div>
              <div className="rounded-2xl border border-border-beige bg-ivory p-5">
                <p className="text-[10px] uppercase tracking-wider text-warm-gray">
                  Context Reference
                </p>
                <p className="mt-2 font-serif text-3xl tabular-nums text-charcoal">
                  {exposure.equivalentCigaretteRef}
                </p>
                <p className="mt-1 text-[10px] text-warm-gray">
                  Rough eq. cig. (Berkeley Earth)
                </p>
              </div>
            </div>
          </div>
          <p className="mt-5 border-t border-border-beige pt-3 text-[11px] text-warm-gray">
            {exposure.note} Guidance aligns with general CPCB/WHO public-health
            communication principles.
          </p>
        </section>
      </div>
    </div>
  );
}
