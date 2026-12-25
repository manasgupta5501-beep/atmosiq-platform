import { NextRequest, NextResponse } from "next/server";
import { buildHistoricalSeries } from "@/lib/environmental-data";
import { getLocationById } from "@/lib/locations";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const locationId = req.nextUrl.searchParams.get("location") ?? "lucknow";
  const days = Math.min(730, Math.max(7, Number(req.nextUrl.searchParams.get("days") ?? 365)));
  const format = req.nextUrl.searchParams.get("format");
  const location = getLocationById(locationId);
  const records = buildHistoricalSeries(location.id, days);

  if (format === "csv") {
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
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="atmosiq-${location.id}-${days}d.csv"`,
      },
    });
  }

  return NextResponse.json({
    location,
    days,
    dataStatus: "reference_demo",
    note: "Historical series represents deterministic verification data for analytics exploration until ERA5/CPCB archive ingestion is configured.",
    records,
  });
}
