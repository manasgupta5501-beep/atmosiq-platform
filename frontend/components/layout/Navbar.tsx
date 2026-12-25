"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, MapPin, Menu, Search, X } from "lucide-react";
import { useAtmosphere } from "@/hooks/useAtmosphere";
import { LOCATIONS } from "@/lib/locations";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/dashboard", label: "Live AQI" },
  { href: "/forecast", label: "Forecast" },
  { href: "/weather", label: "Weather" },
  { href: "/explore", label: "Explore" },
  { href: "/health", label: "Health & Safety" },
  { href: "/about", label: "About" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { locationId, setLocationId } = useAtmosphere();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [locOpen, setLocOpen] = useState(false);
  const [query, setQuery] = useState("");

  const currentLoc =
    LOCATIONS.find((l) => l.id === locationId) ?? LOCATIONS[0];

  const filteredLocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return LOCATIONS;
    return LOCATIONS.filter(
      (l) =>
        l.city.toLowerCase().includes(q) ||
        l.state.toLowerCase().includes(q) ||
        l.stationName.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <header className="sticky top-0 z-40 border-b border-border-beige bg-ivory/95 backdrop-blur-sm">
      <div className="mx-auto flex h-[74px] max-w-[1380px] items-center justify-between gap-4 px-5 sm:px-8">
        {/* Brand */}
        <Link href="/" className="group flex shrink-0 items-center gap-2.5">
          <span className="relative flex h-9 w-9 items-center justify-center rounded-full border border-muted-brown/50 bg-cream transition group-hover:border-dark-brown">
            <span className="h-4 w-4 rounded-full border border-taupe" />
            <span className="absolute h-1.5 w-1.5 rounded-full bg-dark-brown" />
          </span>
          <div className="flex flex-col leading-none">
            <span className="font-serif text-lg font-semibold tracking-[0.14em] text-dark-brown">
              ATMOSIQ
            </span>
            <span className="mt-0.5 text-[9px] font-medium uppercase tracking-[0.18em] text-warm-gray">
              Atmospheric Lab
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-full px-3.5 py-2 text-[13px] font-medium tracking-wide transition-colors",
                  active
                    ? "bg-beige text-charcoal"
                    : "text-dark-brown/80 hover:bg-beige/60 hover:text-charcoal"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2.5">
          {/* Location Selector */}
          <div className="relative hidden sm:block">
            <button
              onClick={() => {
                setLocOpen((v) => !v);
                setSearchOpen(false);
              }}
              className="flex items-center gap-1.5 rounded-full border border-border-beige bg-cream px-3.5 py-2 text-xs font-medium text-dark-brown transition hover:border-taupe"
            >
              <MapPin className="h-3.5 w-3.5 text-muted-brown" />
              <span>{currentLoc.city}</span>
              <ChevronDown className="h-3.5 w-3.5 text-warm-gray" />
            </button>
            {locOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-border-beige bg-cream p-2 shadow-warm-lg">
                <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-brown">
                  Select Monitoring Hub
                </p>
                <div className="max-h-72 overflow-y-auto">
                  {LOCATIONS.map((loc) => (
                    <button
                      key={loc.id}
                      onClick={() => {
                        setLocationId(loc.id);
                        setLocOpen(false);
                      }}
                      className={cn(
                        "flex w-full flex-col rounded-xl px-3 py-2 text-left transition",
                        loc.id === locationId
                          ? "bg-beige text-charcoal"
                          : "hover:bg-ivory text-dark-brown"
                      )}
                    >
                      <span className="text-sm font-medium">{loc.name}</span>
                      <span className="text-[11px] text-warm-gray">
                        {loc.stationCode} · {loc.region}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Search Toggle */}
          <button
            onClick={() => {
              setSearchOpen((v) => !v);
              setLocOpen(false);
            }}
            aria-label="Search locations and pages"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border-beige bg-cream text-dark-brown transition hover:border-taupe"
          >
            <Search className="h-4 w-4" />
          </button>

          {/* Dashboard CTA */}
          <Link
            href="/dashboard"
            className="hidden rounded-full bg-taupe px-4 py-2 text-xs font-semibold tracking-wide text-charcoal transition hover:bg-taupe-hover md:inline-flex"
          >
            Dashboard
          </Link>

          {/* Mobile Menu */}
          <button
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border-beige bg-cream text-dark-brown lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Inline Search Panel */}
      {searchOpen && (
        <div className="border-t border-border-beige bg-cream/95 px-5 py-4 sm:px-8">
          <div className="mx-auto max-w-2xl">
            <div className="flex items-center gap-3 rounded-full border border-border-btn bg-ivory px-4 py-2.5">
              <Search className="h-4 w-4 text-muted-brown" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search city, state, or station (e.g. Lucknow, Varanasi, Delhi)…"
                className="w-full bg-transparent text-sm text-charcoal placeholder:text-warm-gray focus:outline-none"
              />
              <button
                onClick={() => {
                  setQuery("");
                  setSearchOpen(false);
                }}
                className="text-warm-gray hover:text-dark-brown"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {filteredLocs.map((loc) => (
                <button
                  key={loc.id}
                  onClick={() => {
                    setLocationId(loc.id);
                    setSearchOpen(false);
                    setQuery("");
                    if (pathname === "/") router.push("/dashboard");
                  }}
                  className="rounded-full border border-border-beige bg-ivory px-3.5 py-1.5 text-xs text-dark-brown transition hover:border-taupe hover:bg-beige"
                >
                  {loc.name}
                </button>
              ))}
              {filteredLocs.length === 0 && (
                <span className="text-xs text-warm-gray">
                  No matching stations found.
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-border-beige bg-cream px-5 py-5 lg:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "rounded-xl px-4 py-2.5 text-sm font-medium",
                    active
                      ? "bg-beige text-charcoal"
                      : "text-dark-brown hover:bg-ivory"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/analytics"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-4 py-2.5 text-sm font-medium text-dark-brown hover:bg-ivory"
            >
              Historical Analytics
            </Link>
          </div>
          <div className="mt-4 border-t border-border-beige pt-4">
            <label className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-brown">
              Monitoring Location
            </label>
            <select
              value={locationId}
              onChange={(e) => {
                setLocationId(e.target.value);
                setMobileOpen(false);
              }}
              className="mt-2 w-full rounded-xl border border-border-btn bg-ivory px-3 py-2.5 text-sm text-charcoal focus:outline-none"
            >
              {LOCATIONS.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} — {l.stationCode}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </header>
  );
}
