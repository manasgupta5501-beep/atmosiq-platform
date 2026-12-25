"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import { getAQIStyle } from "@/lib/aqi";
import type { FireHotspot, MonitoringLocation } from "@/types/atmosiq";

export interface MapStationItem {
  location: MonitoringLocation;
  aqi: number;
  pm25: number;
  pm10: number;
  temperatureC: number;
  windSpeedKmh: number;
  windDirectionDeg: number;
  category: string;
  forecast24: number;
  forecast48: number;
  forecast72: number;
}

export default function PollutionMap({
  stations,
  fires,
  selectedId,
  onSelectStation,
  showHeatmap,
  showFires,
  showVectors,
  timeStep,
}: {
  stations: MapStationItem[];
  fires: FireHotspot[];
  selectedId: string;
  onSelectStation: (id: string) => void;
  showHeatmap: boolean;
  showFires: boolean;
  showVectors: boolean;
  timeStep: 0 | 24 | 48 | 72;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const selected =
    stations.find((s) => s.location.id === selectedId) ?? stations[0];

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [selected?.location.lat ?? 26.8467, selected?.location.lon ?? 80.9462],
      zoom: 6,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 18,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-center smoothly on selected city change
  useEffect(() => {
    if (!mapRef.current || !selected) return;
    mapRef.current.flyTo(
      [selected.location.lat, selected.location.lon],
      Math.max(mapRef.current.getZoom(), 6),
      { duration: 0.65 }
    );
  }, [selected?.location.id, selected?.location.lat, selected?.location.lon, selected]);

  // Render dynamic layers
  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group || !selected) return;
    group.clearLayers();

    const getActiveAqi = (s: MapStationItem) => {
      if (timeStep === 24) return s.forecast24;
      if (timeStep === 48) return s.forecast48;
      if (timeStep === 72) return s.forecast72;
      return s.aqi;
    };

    // Heatmap influence circles
    if (showHeatmap) {
      stations.forEach((s) => {
        const val = getActiveAqi(s);
        const style = getAQIStyle(val);
        L.circle([s.location.lat, s.location.lon], {
          radius: Math.max(45000, val * 360),
          color: "transparent",
          fillColor: style.color,
          fillOpacity: 0.16,
        }).addTo(group);
      });
    }

    // Upwind smoke corridor lines
    if (showVectors && showFires) {
      fires
        .filter((f) => f.upwindAligned)
        .slice(0, 4)
        .forEach((f) => {
          L.polyline(
            [
              [f.lat, f.lon],
              [selected.location.lat, selected.location.lon],
            ],
            {
              color: "#8C7863",
              weight: 1.5,
              dashArray: "6 6",
              opacity: 0.72,
            }
          ).addTo(group);
        });
    }

    // Fire hotspot markers
    if (showFires) {
      fires.forEach((f) => {
        const marker = L.circleMarker([f.lat, f.lon], {
          radius: Math.max(5, Math.min(11, f.frpMw / 4)),
          color: "#7A1216",
          weight: 1.5,
          fillColor: "#D86C1F",
          fillOpacity: 0.85,
        });
        marker.bindPopup(
          `<div style="min-width:180px;font-family:Inter,sans-serif;font-size:12px;color:#302B25;">
            <strong style="font-family:'Playfair Display',serif;font-size:14px;color:#574838;">Thermal Anomaly</strong><br/>
            <span style="font-size:11px;color:#82786B;">${f.regionLabel}</span>
            <div style="margin-top:8px;font-size:11px;line-height:1.5;">
              Detected: ${f.acqDate} ${f.acqTime}<br/>
              FRP Intensity: ${f.frpMw} MW<br/>
              Distance: ${f.distanceKm} km (${f.bearingLabel})<br/>
              Satellite: ${f.satellite}
            </div>
            <div style="margin-top:6px;padding-top:6px;border-top:1px solid #DED4C5;font-size:10px;color:#82786B;">
              Does not prove ground-level pollution causation.
            </div>
          </div>`
        );
        marker.addTo(group);
      });
    }

    // Station markers
    stations.forEach((s) => {
      const val = getActiveAqi(s);
      const style = getAQIStyle(val);
      const isSelected = s.location.id === selectedId;
      const marker = L.circleMarker([s.location.lat, s.location.lon], {
        radius: isSelected ? 12 : 9,
        color: isSelected ? "#302B25" : "#FAF7F0",
        weight: isSelected ? 2.5 : 2,
        fillColor: style.color,
        fillOpacity: 0.92,
      });
      marker.bindPopup(
        `<div style="min-width:175px;font-family:Inter,sans-serif;font-size:12px;color:#302B25;">
          <strong style="font-family:'Playfair Display',serif;font-size:16px;">${s.location.name}</strong><br/>
          <span style="font-size:11px;color:#82786B;">${s.location.stationName}</span>
          <div style="margin-top:8px;padding-top:8px;border-top:1px solid #DED4C5;display:flex;justify-content:space-between;align-items:center;">
            <strong>${timeStep === 0 ? "Current" : `+${timeStep}h`} AQI: ${val}</strong>
            <span style="color:${style.textColor};font-weight:600;">${style.name}</span>
          </div>
          <div style="margin-top:4px;font-size:11px;color:#82786B;">
            PM2.5: ${s.pm25} µg/m³ · Wind: ${s.windSpeedKmh} km/h
          </div>
        </div>`
      );
      marker.on("click", () => onSelectStation(s.location.id));
      marker.addTo(group);
    });
  }, [stations, fires, selectedId, onSelectStation, showHeatmap, showFires, showVectors, timeStep, selected]);

  return (
    <div className="atmosiq-map-container h-full w-full overflow-hidden rounded-editorial border border-border-beige bg-beige">
      <div
        ref={containerRef}
        className="h-full w-full"
        style={{ background: "#EDE5D8" }}
      />
    </div>
  );
}
