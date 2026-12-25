"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Flame, Info, Layers, MapPin, Wind } from "lucide-react";
import { AQIBadge } from "@/components/ui/AQIBadge";
import { DataBadge } from "@/components/ui/DataBadge";
import { SourceBanner } from "@/components/ui/SourceBanner";
import { useAtmosphere } from "@/hooks/useAtmosphere";
import {
  buildReferenceFireHotspots,
  getAllStationsSummary,
} from "@/lib/environmental-data";
import { LOCATIONS } from "@/lib/locations";
import { haversineKm } from "@/lib/utils";
import type { FireHotspot } from "@/types/atmosiq";

const PollutionMap = dynamic(
  () => import("@/components/maps/PollutionMap"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center rounded-editorial border border-border-beige bg-beige text-sm text-warm-gray">
        Loading interactive atmospheric map…
      </div>
    ),
  }
);

export default function ExplorePage() {
  const { locationId, setLocationId, snapshot } = useAtmosphere();
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showFires, setShowFires] = useState(true);
  const [showVectors, setShowVectors] = useState(true);
  const [timeStep, setTimeStep] = useState<0 | 24 | 48 | 72>(0);
  const [fires, setFires] = useState<FireHotspot[]>(() =>
    buildReferenceFireHotspots(snapshot.location)
  );
  const [fireStatus, setFireStatus] = useState<"live" | "reference_demo">("reference_demo");
  const [fireNote, setFireNote] = useState("");

  const stations = useMemo(() => getAllStationsSummary(), []);

  useEffect(() => {
    let active = true;
    fetch(`/api/fires?location=${encodeURIComponent(locationId)}`)
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        if (Array.isArray(d.hotspots)) {
          setFires(d.hotspots);
          setFireStatus(d.dataStatus === "live" ? "live" : "reference_demo");
          setFireNote(d.note ?? "");
        }
      })
      .catch(() => {
        if (!active) return;
        setFires(buildReferenceFireHotspots(snapshot.location));
        setFireStatus("reference_demo");
      });
    return () => {
      active = false;
    };
  }, [locationId, snapshot.location]);

  const selectedStation =
    stations.find((s) => s.location.id === locationId) ?? stations[0];

  const nearby = useMemo(() => {
    return LOCATIONS.filter((l) => l.id !== locationId)
      .map((l) => ({
        ...l,
        distKm: Math.round(
          haversineKm(
            selectedStation.location.lat,
            selectedStation.location.lon,
            l.lat,
            l.lon
          )
        ),
      }))
      .sort((a, b) => a.distKm - b.distKm)
      .slice(0, 3);
  }, [locationId, selectedStation]);

  return (
    <div className="bg-ivory py-10 sm:py-14">
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="section-eyebrow">Geospatial & Source Tracking</p>
            <h1 className="section-title mt-2">
              Interactive Pollution Map & Fire Hotspots
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-warm-gray">
              Hyperlocal station overlays, time-stepped forecast horizons, upwind
              corridor screening, and NASA FIRMS satellite fire anomaly tracking.
            </p>
          </div>
          <div className="inline-flex rounded-full border border-border-btn bg-cream p-1 text-xs">
            {([0, 24, 48, 72] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTimeStep(t)}
                className={`rounded-full px-3.5 py-1.5 font-medium transition ${
                  timeStep === t
                    ? "bg-taupe text-charcoal"
                    : "text-warm-gray hover:text-dark-brown"
                }`}
              >
                {t === 0 ? "Now" : `+${t}h`}
              </button>
            ))}
          </div>
        </div>

        <SourceBanner />

        {/* Layer Controls */}
        <div className="mb-5 flex flex-wrap items-center gap-2.5">
          <span className="mr-1 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-brown">
            <Layers className="h-3.5 w-3.5" />
            Map Layers
          </span>
          {[
            { label: "AQI Influence Overlay", active: showHeatmap, toggle: () => setShowHeatmap((v) => !v) },
            { label: "Fire Hotspots", active: showFires, toggle: () => setShowFires((v) => !v) },
            { label: "Upwind Corridor Lines", active: showVectors, toggle: () => setShowVectors((v) => !v) },
          ].map((l) => (
            <button
              key={l.label}
              onClick={l.toggle}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                l.active
                  ? "border-taupe bg-sand text-charcoal"
                  : "border-border-beige bg-cream text-warm-gray"
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>

        {/* Map + Side Drawer */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="h-[520px] lg:col-span-8 lg:h-[600px]">
            <PollutionMap
              stations={stations}
              fires={fires}
              selectedId={locationId}
              onSelectStation={setLocationId}
              showHeatmap={showHeatmap}
              showFires={showFires}
              showVectors={showVectors}
              timeStep={timeStep}
            />
          </div>

          <aside className="editorial-card flex flex-col justify-between p-6 lg:col-span-4">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-brown">
                    <MapPin className="h-3 w-3" /> Selected Station
                  </span>
                  <h2 className="mt-1 font-serif text-3xl text-dark-brown">
                    {selectedStation.location.city}
                  </h2>
                  <p className="text-xs text-warm-gray">
                    {selectedStation.location.stationName}
                  </p>
                </div>
                <AQIBadge value={snapshot.aqi} size="md" />
              </div>

              <div className="mt-6 grid grid-cols-3 gap-3">
                <div className="rounded-2xl border border-border-beige bg-ivory p-3 text-center">
                  <p className="text-[10px] uppercase tracking-wider text-warm-gray">
                    AQI
                  </p>
                  <p className="mt-1 font-serif text-2xl tabular-nums text-charcoal">
                    {snapshot.aqi}
                  </p>
                </div>
                <div className="rounded-2xl border border-border-beige bg-ivory p-3 text-center">
                  <p className="text-[10px] uppercase tracking-wider text-warm-gray">
                    PM2.5
                  </p>
                  <p className="mt-1 font-serif text-2xl tabular-nums text-charcoal">
                    {snapshot.pollutants.find((p) => p.key === "pm25")?.value}
                  </p>
                </div>
                <div className="rounded-2xl border border-border-beige bg-ivory p-3 text-center">
                  <p className="text-[10px] uppercase tracking-wider text-warm-gray">
                    PM10
                  </p>
                  <p className="mt-1 font-serif text-2xl tabular-nums text-charcoal">
                    {snapshot.pollutants.find((p) => p.key === "pm10")?.value}
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-2xl border border-border-beige bg-beige/60 p-4">
                <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-brown">
                  <Wind className="h-3 w-3" /> Weather Conditions
                </p>
                <p className="mt-1.5 text-xs text-charcoal">
                  {snapshot.weather.temperatureC}°C · RH {snapshot.weather.humidityPct}% ·{" "}
                  Wind {snapshot.weather.windSpeedKmh} km/h ({snapshot.weather.windDirectionLabel})
                </p>
              </div>

              {/* 24/48/72h Strip */}
              <div className="mt-5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-brown">
                  Multi-Horizon Forecast
                </p>
                <div className="mt-2 grid grid-cols-3 gap-2.5">
                  {[
                    { label: "+24h", val: selectedStation.forecast24 },
                    { label: "+48h", val: selectedStation.forecast48 },
                    { label: "+72h", val: selectedStation.forecast72 },
                  ].map((f) => (
                    <div
                      key={f.label}
                      className="rounded-xl border border-border-beige bg-cream p-3 text-center"
                    >
                      <p className="text-[10px] text-warm-gray">{f.label}</p>
                      <p className="mt-1 font-serif text-xl tabular-nums text-charcoal">
                        {f.val}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Nearby Stations */}
              <div className="mt-5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-brown">
                  Nearby Stations
                </p>
                <div className="mt-2 space-y-2">
                  {nearby.map((n) => (
                    <button
                      key={n.id}
                      onClick={() => setLocationId(n.id)}
                      className="flex w-full items-center justify-between rounded-xl border border-border-beige bg-ivory px-3.5 py-2.5 text-left text-xs transition hover:border-taupe"
                    >
                      <span className="font-medium text-charcoal">{n.name}</span>
                      <span className="text-warm-gray">{n.distKm} km</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <p className="mt-5 border-t border-border-beige pt-3 text-[11px] text-warm-gray">
              Pollution movement vectors highlight geometric upwind bearings only.
              Full plume attribution requires HYSPLIT or chemical transport models.
            </p>
          </aside>
        </div>

        {/* NASA FIRMS Source Tracking Table */}
        <section id="fires" className="mt-10 rounded-editorial border border-border-beige bg-beige/60 p-6 sm:p-7">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-muted-brown" />
                <p className="section-eyebrow">Pollution Source Tracking</p>
              </div>
              <h2 className="mt-1 font-serif text-2xl text-dark-brown">
                Active Fire Hotspot Detections (NASA FIRMS Ready)
              </h2>
            </div>
            <DataBadge status={fireStatus} />
          </div>

          <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-sand-accent bg-cream p-3.5 text-xs text-dark-brown">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-brown" />
            <p>
              {fireNote ||
                "Satellite fire hotspots indicate thermal anomalies only. They never prove ground-level pollution causation at a downwind city without HYSPLIT trajectory and atmospheric dispersion modeling."}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead>
                <tr className="border-b border-border-beige text-[10px] uppercase tracking-[0.15em] text-muted-brown">
                  <th className="py-2.5">Region / Coordinates</th>
                  <th className="py-2.5">Timestamp</th>
                  <th className="py-2.5">Satellite</th>
                  <th className="py-2.5">FRP (MW)</th>
                  <th className="py-2.5">Confidence</th>
                  <th className="py-2.5">Distance from {snapshot.location.city}</th>
                  <th className="py-2.5">Upwind Sector</th>
                </tr>
              </thead>
              <tbody>
                {fires.map((f) => (
                  <tr key={f.id} className="border-b border-border-beige/60">
                    <td className="py-2.5">
                      <p className="font-medium text-charcoal">{f.regionLabel}</p>
                      <p className="text-[11px] text-warm-gray">
                        {f.lat.toFixed(2)}°N, {f.lon.toFixed(2)}°E
                      </p>
                    </td>
                    <td className="py-2.5 text-warm-gray">
                      {f.acqDate} · {f.acqTime}
                    </td>
                    <td className="py-2.5 text-dark-brown">{f.satellite}</td>
                    <td className="py-2.5 font-semibold tabular-nums text-charcoal">
                      {f.frpMw} MW
                    </td>
                    <td className="py-2.5 capitalize text-warm-gray">{f.confidence}</td>
                    <td className="py-2.5 tabular-nums text-charcoal">
                      {f.distanceKm} km ({f.bearingLabel})
                    </td>
                    <td className="py-2.5">
                      <span className="rounded-full border border-border-btn bg-cream px-2.5 py-0.5 text-[10px] font-medium text-dark-brown">
                        {f.upwindAligned ? "NW/W Sector" : "Cross-wind"}
                      </span>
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
