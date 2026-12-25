import { NextResponse } from "next/server";
import { getAllStationsSummary } from "@/lib/environmental-data";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    timestamp: new Date().toISOString(),
    dataStatus: "reference_demo",
    stations: getAllStationsSummary(),
    note: "Station summary grid uses deterministic reference profiles unless backend FastAPI station fusion is connected.",
  });
}
