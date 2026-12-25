import React from "react";
import { getAQIStyle } from "@/lib/aqi";
import { cn } from "@/lib/utils";
import type { AQICategoryName } from "@/types/atmosiq";

/**
 * Standard environmental AQI health-status indicator.
 * Strictly reserved for actual AQI readings and health warnings.
 */
export function AQIBadge({
  value,
  category,
  size = "md",
  showRange = false,
  className,
}: {
  value?: number;
  category?: AQICategoryName;
  size?: "sm" | "md" | "lg";
  showRange?: boolean;
  className?: string;
}) {
  const style = getAQIStyle(category ?? value ?? 0);

  return (
    <span
      style={{
        backgroundColor: style.bgTint,
        borderColor: style.borderTint,
        color: style.textColor,
      }}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-medium tracking-wide",
        size === "sm" && "px-2.5 py-0.5 text-[11px]",
        size === "md" && "px-3 py-1 text-xs",
        size === "lg" && "px-4 py-1.5 text-sm",
        className
      )}
    >
      <span
        style={{ backgroundColor: style.color }}
        className={cn(
          "rounded-full",
          size === "sm" ? "h-1.5 w-1.5" : "h-2 w-2"
        )}
      />
      <span>{style.name}</span>
      {showRange && <span className="opacity-75">({style.range})</span>}
    </span>
  );
}
