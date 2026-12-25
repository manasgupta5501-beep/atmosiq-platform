import { NextRequest, NextResponse } from "next/server";
import { buildReferenceFireHotspots } from "@/lib/environmental-data";
import { getLocationById } from "@/lib/locations";
import { bearingDeg, degToCompass, haversineKm } from "@/lib/utils";
import type { FireHotspot } from "@/types/atmosiq";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const locationId = req.nextUrl.searchParams.get("location") ?? "lucknow";
  const location = getLocationById(locationId);
  const firmsKey = process.env.FIRMS_MAP_KEY;

  if (firmsKey) {
    try {
      // Bounding box across Northern & Central India (W,S,E,N)
      const url = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${encodeURIComponent(
        firmsKey
      )}/VIIRS_SNPP_NRT/68,18,90,34/2`;
      const res = await fetch(url, { cache: "no-store" });
      if (res.ok) {
        const csv = await res.text();
        const lines = csv.trim().split("\n");
        const headers = lines[0]?.split(",") ?? [];
        const idx = (k: string) => headers.indexOf(k);
        const parsed: Array<FireHotspot | null> = lines
          .slice(1, 80)
          .map((line, i): FireHotspot | null => {
            const cols = line.split(",");
            const lat = parseFloat(cols[idx("latitude")]);
            const lon = parseFloat(cols[idx("longitude")]);
            if (Number.isNaN(lat) || Number.isNaN(lon)) return null;
            const brg = bearingDeg(location.lat, location.lon, lat, lon);
            const rawConf = (cols[idx("confidence")] || "n").toLowerCase();
            const confidence: FireHotspot["confidence"] = rawConf.startsWith("h")
              ? "high"
              : rawConf.startsWith("l")
              ? "low"
              : "nominal";
            return {
              id: `firms-${i}`,
              lat,
              lon,
              acqDate: cols[idx("acq_date")] || "",
              acqTime: `${cols[idx("acq_time")] || ""} UTC`,
              brightnessK: parseFloat(cols[idx("bright_ti4")]) || 320,
              frpMw: parseFloat(cols[idx("frp")]) || 0,
              confidence,
              satellite: cols[idx("satellite")] || "VIIRS",
              distanceKm: Math.round(haversineKm(location.lat, location.lon, lat, lon)),
              bearingLabel: degToCompass(brg),
              upwindAligned: brg >= 250 && brg <= 345,
              regionLabel: `${lat.toFixed(2)}°N, ${lon.toFixed(2)}°E`,
              dataStatus: "live",
            };
          });
        const hotspots: FireHotspot[] = parsed
          .filter((x): x is FireHotspot => x !== null)
          .sort((a, b) => a.distanceKm - b.distanceKm)
          .slice(0, 30);

        return NextResponse.json({
          dataStatus: "live",
          source: "NASA FIRMS VIIRS_SNPP_NRT",
          count: hotspots.length,
          hotspots,
          note: "Satellite thermal anomalies indicate potential fire activity and do NOT prove ground-level pollution causation at any city without trajectory/chemistry modeling (e.g. HYSPLIT/WRF-Chem).",
        });
      }
    } catch {
      // Fall through cleanly
    }
  }

  const ref = buildReferenceFireHotspots(location);
  return NextResponse.json({
    dataStatus: "reference_demo",
    source: "Reference Fire Hotspot Catalog (FIRMS_MAP_KEY not configured)",
    count: ref.length,
    hotspots: ref,
    note: "FIRMS_MAP_KEY is unset. Displaying illustrative regional reference positions only. Fire hotspots never prove ground-level causation without trajectory modeling.",
  });
}
