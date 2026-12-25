"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Droplets,
  MapPin,
  Search,
  Thermometer,
  Wind,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AQIBadge } from "@/components/ui/AQIBadge";
import { DataBadge } from "@/components/ui/DataBadge";
import { useAtmosphere } from "@/hooks/useAtmosphere";
import { getAQIStyle } from "@/lib/aqi";
import { LOCATIONS } from "@/lib/locations";
import { formatTimeShort } from "@/lib/utils";

const CIRCULAR_LINKS = [
  {
    title: "Live Air",
    subtitle: "Real-time pollutants & NAQI",
    href: "/dashboard",
    image: "/images/circle-live-air.jpg",
  },
  {
    title: "Weather",
    subtitle: "Boundary layer & coupling",
    href: "/weather",
    image: "/images/circle-weather.jpg",
  },
  {
    title: "Forecast",
    subtitle: "24, 48 & 72-hour predictions",
    href: "/forecast",
    image: "/images/circle-forecast.jpg",
  },
  {
    title: "Health & Safety",
    subtitle: "Personalized exposure advice",
    href: "/health",
    image: "/images/circle-health.jpg",
  },
];

const FEATURED_INSIGHTS = [
  {
    tag: "Particulate Science",
    title: "Understanding PM2.5",
    excerpt:
      "How microscopic particles smaller than 2.5 micrometers remain suspended for days and penetrate deep into the respiratory tract.",
    href: "/about#methodology",
    image: "/images/insight-pm25.jpg",
    readTime: "4 min read",
  },
  {
    tag: "Dispersion Physics",
    title: "How Wind Influences Air Quality",
    excerpt:
      "Surface wind speed and directional advection control how rapidly urban emissions dilute across regional airsheds.",
    href: "/weather",
    image: "/images/insight-wind.jpg",
    readTime: "5 min read",
  },
  {
    tag: "Atmospheric Layers",
    title: "Temperature Inversion",
    excerpt:
      "Why cool winter mornings trap warm air overhead, compressing the planetary boundary layer and spiking ground concentrations.",
    href: "/weather#inversion",
    image: "/images/insight-inversion.jpg",
    readTime: "6 min read",
  },
  {
    tag: "Climate Cycles",
    title: "Seasonal Pollution Patterns",
    excerpt:
      "Tracing the shift from monsoon wet-deposition scavenging to post-monsoon calm winds and winter thermal trapping.",
    href: "/analytics",
    image: "/images/gallery-analytics.jpg",
    readTime: "5 min read",
  },
];

const GALLERY_ITEMS = [
  {
    title: "AQI Forecasting Engine",
    caption: "Multi-horizon 24/48/72h ensemble predictions with spike alerts & intervals.",
    href: "/forecast",
    image: "/images/gallery-forecasting.jpg",
    index: "01",
  },
  {
    title: "Weather Intelligence",
    caption: "PBL height, solar radiation, wind shear & inversion indicator analysis.",
    href: "/weather",
    image: "/images/circle-weather.jpg",
    index: "02",
  },
  {
    title: "Pollution Heatmap",
    caption: "Interactive Leaflet station network with warm neutral atmospheric layers.",
    href: "/explore",
    image: "/images/hero-atmosphere.jpg",
    index: "03",
  },
  {
    title: "Fire Hotspot Tracking",
    caption: "NASA FIRMS VIIRS thermal anomaly overlays and upwind corridor screening.",
    href: "/explore#fires",
    image: "/images/insight-inversion.jpg",
    index: "04",
  },
  {
    title: "Health Precaution Engine",
    caption: "Profile-tailored guidance, activity matrix & cleaner outdoor window finder.",
    href: "/health",
    image: "/images/circle-health.jpg",
    index: "05",
  },
  {
    title: "Historical Analytics",
    caption: "Seasonal shifts, multi-pollutant trends, correlations & instant CSV export.",
    href: "/analytics",
    image: "/images/gallery-analytics.jpg",
    index: "06",
  },
];

export default function LandingPage() {
  const router = useRouter();
  const { snapshot, locationId, setLocationId } = useAtmosphere();
  const [searchQuery, setSearchQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);

  const aqiStyle = getAQIStyle(snapshot.aqi);
  const pm25 = snapshot.pollutants.find((p) => p.key === "pm25")?.value ?? 0;

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return LOCATIONS.slice(0, 5);
    return LOCATIONS.filter(
      (l) =>
        l.city.toLowerCase().includes(q) ||
        l.state.toLowerCase().includes(q) ||
        l.region.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const handleSelectLocation = (id: string) => {
    setLocationId(id);
    setSearchQuery("");
    setShowSuggestions(false);
    router.push("/dashboard");
  };

  const chartData = snapshot.hourlyObserved24h.slice(-14).map((pt) => ({
    time: pt.label,
    aqi: pt.aqi,
    pm25: pt.pm25,
  }));

  return (
    <div className="bg-ivory">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-ivory pb-20 pt-14 sm:pb-24 sm:pt-20">
        <div className="mx-auto max-w-[1260px] px-5 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: "easeOut" }}
            className="mx-auto max-w-3xl text-center"
          >
            <p className="font-display text-lg italic tracking-wide text-muted-brown sm:text-xl">
              Hello, Earth.
            </p>
            <h1 className="mt-4 font-serif text-4xl font-medium leading-[1.08] tracking-tight text-dark-brown sm:text-6xl lg:text-[4.25rem]">
              Understand the Air.
              <br />
              Predict What Comes Next.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-warm-gray sm:text-lg">
              An intelligent environmental platform connecting air quality,
              weather patterns and atmospheric science to help you stay ahead of
              pollution.
            </p>

            {/* Primary Hero CTAs */}
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
              <Link href="/dashboard" className="btn-primary">
                Explore Live Air Quality
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/forecast" className="btn-secondary">
                View 72-Hour Forecast
              </Link>
            </div>

            {/* Integrated Location Search */}
            <div className="relative mx-auto mt-8 max-w-lg">
              <div className="flex items-center gap-3 rounded-full border border-border-btn bg-cream px-5 py-3 shadow-warm-sm transition focus-within:border-muted-brown">
                <Search className="h-4 w-4 shrink-0 text-muted-brown" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search a city — Lucknow, New Delhi, Varanasi, Agra…"
                  className="w-full bg-transparent text-sm text-charcoal placeholder:text-warm-gray focus:outline-none"
                />
                <span className="hidden rounded-full bg-beige px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-dark-brown sm:inline">
                  {snapshot.location.city}
                </span>
              </div>
              {showSuggestions && (
                <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-border-beige bg-cream p-2 text-left shadow-warm-lg">
                  {suggestions.map((loc) => (
                    <button
                      key={loc.id}
                      onMouseDown={() => handleSelectLocation(loc.id)}
                      className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition hover:bg-beige"
                    >
                      <span className="flex items-center gap-2 font-medium text-charcoal">
                        <MapPin className="h-3.5 w-3.5 text-muted-brown" />
                        {loc.name}
                      </span>
                      <span className="text-xs text-warm-gray">{loc.region}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>

          {/* Hero Visual + Live AQI Summary Card */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.15, ease: "easeOut" }}
            className="relative mx-auto mt-14 max-w-5xl"
          >
            <div className="overflow-hidden rounded-[1.75rem] border border-border-beige bg-cream p-2.5 shadow-warm-lg sm:p-3">
              <div className="relative overflow-hidden rounded-[1.35rem]">
                <img
                  src="/images/hero-atmosphere.jpg"
                  alt="ATMOSIQ minimalist atmospheric city skyline and wind contours"
                  className="aspect-[16/9] w-full object-cover"
                />
                {/* Floating Editorial Live AQI Card */}
                <div className="bottom-4 left-4 right-4 rounded-2xl border border-border-beige bg-cream/95 p-5 shadow-warm sm:absolute sm:left-6 sm:right-auto sm:w-[330px] sm:bottom-6 mt-3 sm:mt-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-medium text-dark-brown">
                      <MapPin className="h-3.5 w-3.5 text-muted-brown" />
                      {snapshot.location.name}
                    </span>
                    <DataBadge status={snapshot.dataStatus} />
                  </div>
                  <div className="mt-3 flex items-end justify-between">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-warm-gray">
                        CPCB NAQI
                      </p>
                      <p className="font-serif text-5xl font-medium tabular-nums leading-none text-charcoal">
                        {snapshot.aqi}
                      </p>
                    </div>
                    <AQIBadge value={snapshot.aqi} size="md" />
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 border-t border-border-beige pt-3 text-center">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-warm-gray">
                        PM2.5
                      </p>
                      <p className="mt-0.5 text-sm font-semibold tabular-nums text-charcoal">
                        {pm25}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-warm-gray">
                        Temp
                      </p>
                      <p className="mt-0.5 text-sm font-semibold tabular-nums text-charcoal">
                        {snapshot.weather.temperatureC}°C
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-warm-gray">
                        Wind
                      </p>
                      <p className="mt-0.5 text-sm font-semibold tabular-nums text-charcoal">
                        {snapshot.weather.windSpeedKmh}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Subtle right-corner tagline plate on desktop */}
                <div className="hidden rounded-2xl border border-border-beige bg-cream/92 px-4 py-3 text-right shadow-warm-sm sm:absolute sm:bottom-6 sm:right-6 sm:block">
                  <p className="font-serif text-sm italic text-dark-brown">
                    “Breathe Before It Happens.”
                  </p>
                  <p className="mt-0.5 text-[10px] uppercase tracking-[0.16em] text-warm-gray">
                    Dominant: {snapshot.dominantPollutant} · PBL {snapshot.weather.pblHeightM}m
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. CIRCULAR NAVIGATION */}
      <section className="border-y border-border-beige bg-beige py-20">
        <div className="mx-auto max-w-[1160px] px-5 sm:px-8">
          <div className="text-center">
            <p className="section-eyebrow">Navigate the Atmosphere</p>
            <h2 className="section-title mt-2">Four Pillars of Intelligence</h2>
          </div>

          <div className="mt-14 grid grid-cols-2 gap-8 sm:gap-10 lg:grid-cols-4">
            {CIRCULAR_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group flex flex-col items-center text-center"
              >
                <div className="relative h-40 w-40 overflow-hidden rounded-full border-2 border-border-beige bg-cream p-2 shadow-warm transition-all duration-300 group-hover:-translate-y-1 group-hover:border-taupe group-hover:shadow-warm-lg sm:h-48 sm:w-48">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="h-full w-full rounded-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <span className="mt-5 inline-flex items-center gap-1 rounded-full border border-border-beige bg-cream px-4 py-1 font-serif text-lg text-dark-brown transition group-hover:border-taupe">
                  {item.title}
                </span>
                <p className="mt-2 max-w-[190px] text-xs leading-relaxed text-warm-gray">
                  {item.subtitle}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. ENVIRONMENTAL INTELLIGENCE (2-Column Editorial Section) */}
      <section className="bg-ivory py-24">
        <div className="mx-auto max-w-[1260px] px-5 sm:px-8">
          <div className="grid items-stretch gap-8 lg:grid-cols-12">
            {/* Left: Large Environmental Visualization */}
            <div className="editorial-card flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="section-eyebrow">Environmental Intelligence</p>
                  <h2 className="mt-2 font-serif text-3xl text-dark-brown">
                    24-Hour Air Quality Trajectory
                  </h2>
                  <p className="mt-1.5 text-sm text-warm-gray">
                    Hourly CPCB NAQI trend for{" "}
                    <span className="font-medium text-charcoal">
                      {snapshot.location.name}
                    </span>
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {LOCATIONS.slice(0, 4).map((l) => (
                    <button
                      key={l.id}
                      onClick={() => setLocationId(l.id)}
                      className={`rounded-full border px-3 py-1 text-xs transition ${
                        l.id === locationId
                          ? "border-taupe bg-sand text-charcoal"
                          : "border-border-beige bg-ivory text-warm-gray hover:text-dark-brown"
                      }`}
                    >
                      {l.city}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-8 h-[280px] w-full sm:h-[310px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={chartData}
                    margin={{ top: 10, right: 10, left: -18, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="beigeArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#B5A38A" stopOpacity={0.42} />
                        <stop offset="95%" stopColor="#FAF7F0" stopOpacity={0.05} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      stroke="#E5DAC9"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="time"
                      tick={{ fill: "#82786B", fontSize: 11 }}
                      axisLine={{ stroke: "#DED4C5" }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: "#82786B", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FAF7F0",
                        borderColor: "#DED4C5",
                        borderRadius: "14px",
                        color: "#302B25",
                        fontSize: "12px",
                        boxShadow: "0 10px 25px -10px rgba(87,72,56,0.18)",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="aqi"
                      name="CPCB AQI"
                      stroke="#574838"
                      strokeWidth={2.2}
                      fillOpacity={1}
                      fill="url(#beigeArea)"
                    />
                    <Area
                      type="monotone"
                      dataKey="pm25"
                      name="PM2.5 (µg/m³)"
                      stroke="#B5A38A"
                      strokeWidth={1.6}
                      strokeDasharray="4 4"
                      fillOpacity={0}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border-beige pt-4 text-xs text-warm-gray">
                <span>
                  Atmospheric Intelligence Score:{" "}
                  <strong className="text-charcoal">
                    {snapshot.intelligenceScore} / 100
                  </strong>
                </span>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1 font-medium text-dark-brown hover:text-charcoal"
                >
                  Open full live telemetry
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Right: Editorial Information Panel */}
            <div className="editorial-card flex flex-col justify-between bg-sand/35 p-6 sm:p-8 lg:col-span-5">
              <div>
                <div className="flex items-center justify-between">
                  <p className="section-eyebrow">Live Snapshot</p>
                  <DataBadge status={snapshot.dataStatus} />
                </div>

                <div className="mt-6 flex items-baseline justify-between gap-4 border-b border-border-beige pb-6">
                  <div>
                    <p className="text-xs uppercase tracking-[0.16em] text-warm-gray">
                      Current AQI
                    </p>
                    <p className="mt-1 font-serif text-6xl font-medium tabular-nums text-charcoal">
                      {snapshot.aqi}
                    </p>
                  </div>
                  <div className="text-right">
                    <AQIBadge value={snapshot.aqi} size="lg" />
                    <p className="mt-2 max-w-[200px] text-xs leading-relaxed text-warm-gray">
                      {aqiStyle.shortGuidance}
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-border-beige bg-cream p-4">
                    <div className="flex items-center gap-2 text-xs text-warm-gray">
                      <Thermometer className="h-3.5 w-3.5 text-muted-brown" />
                      Temperature
                    </div>
                    <p className="mt-2 font-serif text-2xl tabular-nums text-charcoal">
                      {snapshot.weather.temperatureC}°C
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border-beige bg-cream p-4">
                    <div className="flex items-center gap-2 text-xs text-warm-gray">
                      <Droplets className="h-3.5 w-3.5 text-muted-brown" />
                      Humidity
                    </div>
                    <p className="mt-2 font-serif text-2xl tabular-nums text-charcoal">
                      {snapshot.weather.humidityPct}%
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border-beige bg-cream p-4">
                    <div className="flex items-center gap-2 text-xs text-warm-gray">
                      <Wind className="h-3.5 w-3.5 text-muted-brown" />
                      Wind Speed
                    </div>
                    <p className="mt-2 font-serif text-2xl tabular-nums text-charcoal">
                      {snapshot.weather.windSpeedKmh} <span className="font-sans text-xs text-warm-gray">km/h</span>
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border-beige bg-cream p-4">
                    <p className="text-xs text-warm-gray">Category</p>
                    <p className="mt-2 font-serif text-xl text-charcoal">
                      {snapshot.category}
                    </p>
                  </div>
                </div>

                <div className="mt-6 rounded-2xl border border-border-beige bg-cream/90 p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-brown">
                    Pollution Tomorrow Preview
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-dark-brown">
                    {snapshot.tomorrowPreview.summary}
                  </p>
                  <p className="mt-2 text-xs text-warm-gray">
                    24h projected average:{" "}
                    <strong className="text-charcoal">
                      {snapshot.tomorrowPreview.avgAqi}
                    </strong>{" "}
                    · Peak:{" "}
                    <strong className="text-charcoal">
                      {snapshot.tomorrowPreview.peakAqi}
                    </strong>{" "}
                    ({snapshot.tomorrowPreview.peakWindow})
                  </p>
                </div>
              </div>

              <p className="mt-6 text-xs text-warm-gray">
                Last updated at {formatTimeShort(snapshot.timestamp)} ·{" "}
                {snapshot.methodology}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. FEATURED INSIGHTS */}
      <section className="border-y border-border-beige bg-sand/55 py-24">
        <div className="mx-auto max-w-[1260px] px-5 sm:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="section-eyebrow">Editorial Journal</p>
              <h2 className="section-title mt-2">Featured Insights</h2>
            </div>
            <Link href="/about#methodology" className="btn-secondary">
              Explore Research Notes
            </Link>
          </div>

          <div className="mt-12 grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURED_INSIGHTS.map((card) => (
              <Link
                key={card.title}
                href={card.href}
                className="editorial-card-hover group flex flex-col overflow-hidden"
              >
                <div className="overflow-hidden border-b border-border-beige bg-beige">
                  <img
                    src={card.image}
                    alt={card.title}
                    className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-brown">
                    <span>{card.tag}</span>
                    <span className="text-warm-gray">{card.readTime}</span>
                  </div>
                  <h3 className="mt-3 font-serif text-xl leading-snug text-dark-brown group-hover:text-charcoal">
                    {card.title}
                  </h3>
                  <p className="mt-2.5 flex-1 text-xs leading-relaxed text-warm-gray">
                    {card.excerpt}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-1 text-xs font-medium text-dark-brown">
                    Read briefing
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. THREE-COLUMN PROJECT GALLERY */}
      <section className="bg-ivory py-24">
        <div className="mx-auto max-w-[1260px] px-5 sm:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="section-eyebrow">Platform Capabilities</p>
            <h2 className="section-title mt-2">
              Integrated Environmental Gallery
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-warm-gray sm:text-base">
              Six connected analytical studios designed to read like a calm
              research publication while delivering actionable environmental
              intelligence.
            </p>
          </div>

          <div className="mt-14 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {GALLERY_ITEMS.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="editorial-card-hover group flex flex-col overflow-hidden"
              >
                <div className="relative overflow-hidden border-b border-border-beige bg-beige">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute left-4 top-4 rounded-full border border-border-beige bg-cream/92 px-3 py-1 font-serif text-xs text-dark-brown">
                    {item.index}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-serif text-2xl text-dark-brown group-hover:text-charcoal">
                      {item.title}
                    </h3>
                    <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-muted-brown transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-warm-gray">
                    {item.caption}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
