"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { buildReferenceSnapshot } from "@/lib/environmental-data";
import { DEFAULT_LOCATION } from "@/lib/locations";
import type { AtmosphericSnapshot } from "@/types/atmosiq";

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
}

interface AtmosphereContextValue {
  locationId: string;
  setLocationId: (id: string) => void;
  mode: "auto" | "reference";
  setMode: (mode: "auto" | "reference") => void;
  snapshot: AtmosphericSnapshot;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  toast: ToastMessage | null;
  pushToast: (title: string, description?: string) => void;
  dismissToast: () => void;
}

const AtmosphereContext = createContext<AtmosphereContextValue | null>(null);

export function AtmosphereProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [locationId, setLocationIdState] = useState<string>(DEFAULT_LOCATION.id);
  const [mode, setMode] = useState<"auto" | "reference">("auto");
  const [snapshot, setSnapshot] = useState<AtmosphericSnapshot>(() =>
    buildReferenceSnapshot(DEFAULT_LOCATION.id, "Initializing environmental telemetry…")
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const pushToast = useCallback((title: string, description?: string) => {
    const id = `${Date.now()}`;
    setToast({ id, title, description });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  const fetchSnapshot = useCallback(
    async (locId: string, dataMode: "auto" | "reference") => {
      setIsLoading(true);
      setError(null);
      try {
        const query =
          dataMode === "reference"
            ? `/api/air-quality?location=${encodeURIComponent(locId)}&mode=reference`
            : `/api/air-quality?location=${encodeURIComponent(locId)}`;
        const res = await fetch(query, { cache: "no-store" });
        if (!res.ok) {
          throw new Error(`Telemetry API returned ${res.status}`);
        }
        const data: AtmosphericSnapshot = await res.json();
        setSnapshot(data);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to fetch live telemetry";
        setError(msg);
        setSnapshot(
          buildReferenceSnapshot(
            locId,
            `Fallback active (${msg}). Showing clearly labeled Reference Verification Mode.`
          )
        );
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchSnapshot(locationId, mode);
  }, [locationId, mode, fetchSnapshot]);

  const setLocationId = useCallback(
    (id: string) => {
      setLocationIdState(id);
      pushToast("Location updated", `Loading atmospheric profile for ${id.toUpperCase()}.`);
    },
    [pushToast]
  );

  const refresh = useCallback(async () => {
    await fetchSnapshot(locationId, mode);
    pushToast("Data refreshed", "Atmospheric telemetry and forecast horizons updated.");
  }, [locationId, mode, fetchSnapshot, pushToast]);

  return (
    <AtmosphereContext.Provider
      value={{
        locationId,
        setLocationId,
        mode,
        setMode,
        snapshot,
        isLoading,
        error,
        refresh,
        toast,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </AtmosphereContext.Provider>
  );
}

export function useAtmosphere() {
  const ctx = useContext(AtmosphereContext);
  if (!ctx) {
    throw new Error("useAtmosphere must be used inside AtmosphereProvider");
  }
  return ctx;
}
