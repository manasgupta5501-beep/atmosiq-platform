import React from "react";
import { cn } from "@/lib/utils";

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-editorial border border-border-beige bg-cream p-6",
        className
      )}
    >
      <div className="h-3 w-24 rounded-full bg-sand" />
      <div className="mt-4 h-8 w-32 rounded-lg bg-beige" />
      <div className="mt-3 h-3 w-full rounded-full bg-beige" />
      <div className="mt-2 h-3 w-2/3 rounded-full bg-beige" />
    </div>
  );
}
