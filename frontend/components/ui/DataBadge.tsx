import React from "react";
import { cn } from "@/lib/utils";
import type { DataStatus } from "@/types/atmosiq";

const STATUS_MAP: Record<DataStatus, { label: string; tone: string }> = {
  live: {
    label: "Live Feed",
    tone: "border-dark-brown/30 bg-sand/70 text-charcoal",
  },
  reanalysis: {
    label: "Reanalysis",
    tone: "border-border-beige bg-beige text-dark-brown",
  },
  forecast: {
    label: "Forecast",
    tone: "border-border-beige bg-beige text-dark-brown",
  },
  ml_estimate: {
    label: "ML Estimate",
    tone: "border-sand-accent bg-sand/60 text-dark-brown",
  },
  reference_demo: {
    label: "Reference Mode",
    tone: "border-muted-brown/40 bg-beige text-dark-brown",
  },
  key_required: {
    label: "API Key Needed",
    tone: "border-border-btn bg-ivory text-warm-gray",
  },
  unavailable: {
    label: "Unavailable",
    tone: "border-border-btn bg-ivory text-warm-gray",
  },
};

export function DataBadge({
  status,
  customLabel,
  className,
}: {
  status: DataStatus;
  customLabel?: string;
  className?: string;
}) {
  const meta = STATUS_MAP[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em]",
        meta.tone,
        className
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          status === "live"
            ? "bg-dark-brown animate-pulse"
            : status === "reference_demo"
            ? "bg-muted-brown"
            : "bg-warm-gray/60"
        )}
      />
      {customLabel ?? meta.label}
    </span>
  );
}
