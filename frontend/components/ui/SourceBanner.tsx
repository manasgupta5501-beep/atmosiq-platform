"use client";

import React from "react";
import { RefreshCw } from "lucide-react";
import { DataBadge } from "@/components/ui/DataBadge";
import { useAtmosphere } from "@/hooks/useAtmosphere";
import { formatDateTimeReadable } from "@/lib/utils";

export function SourceBanner() {
  const { snapshot, mode, setMode, refresh, isLoading } = useAtmosphere();

  return (
    <div className="mb-8 flex flex-col justify-between gap-3 rounded-2xl border border-border-beige bg-beige/70 px-5 py-3.5 sm:flex-row sm:items-center">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-dark-brown">
        <DataBadge
          status={snapshot.dataStatus}
          customLabel={
            snapshot.dataStatus === "live"
              ? "Live Open-Meteo / CAMS"
              : "Reference Mode (Non-Live)"
          }
        />
        <span className="font-medium">
          {snapshot.location.stationName} ({snapshot.location.stationCode})
        </span>
        <span className="text-warm-gray">
          Updated {formatDateTimeReadable(snapshot.timestamp)}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <div className="inline-flex rounded-full border border-border-btn bg-cream p-0.5 text-[11px]">
          <button
            onClick={() => setMode("auto")}
            className={`rounded-full px-3 py-1 font-medium transition ${
              mode === "auto"
                ? "bg-taupe text-charcoal"
                : "text-warm-gray hover:text-dark-brown"
            }`}
          >
            Auto Live
          </button>
          <button
            onClick={() => setMode("reference")}
            className={`rounded-full px-3 py-1 font-medium transition ${
              mode === "reference"
                ? "bg-taupe text-charcoal"
                : "text-warm-gray hover:text-dark-brown"
            }`}
          >
            Reference
          </button>
        </div>

        <button
          onClick={() => refresh()}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 rounded-full border border-border-btn bg-cream px-3 py-1.5 text-[11px] font-medium text-dark-brown transition hover:border-taupe disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 ${isLoading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>
    </div>
  );
}
