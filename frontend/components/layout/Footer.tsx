import React from "react";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-border-beige bg-beige">
      <div className="mx-auto max-w-[1380px] px-5 py-16 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-9 w-9 items-center justify-center rounded-full border border-muted-brown/50 bg-cream">
                <span className="h-4 w-4 rounded-full border border-taupe" />
                <span className="absolute h-1.5 w-1.5 rounded-full bg-dark-brown" />
              </span>
              <span className="font-serif text-xl font-semibold tracking-[0.14em] text-dark-brown">
                ATMOSIQ
              </span>
            </div>
            <p className="mt-4 font-serif text-2xl italic text-dark-brown">
              Breathe Before It Happens.
            </p>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-warm-gray">
              An AI-powered environmental intelligence platform connecting air
              quality observations, atmospheric physics, meteorological
              forecasting, and transparent public-health guidance.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            <div>
              <h4 className="section-eyebrow mb-4">Platform</h4>
              <ul className="space-y-2.5 text-sm text-dark-brown">
                <li><Link href="/dashboard" className="hover:text-charcoal">Live Air Quality</Link></li>
                <li><Link href="/forecast" className="hover:text-charcoal">72-Hour Forecast</Link></li>
                <li><Link href="/weather" className="hover:text-charcoal">Weather Coupling</Link></li>
                <li><Link href="/explore" className="hover:text-charcoal">Pollution Map</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="section-eyebrow mb-4">Intelligence</h4>
              <ul className="space-y-2.5 text-sm text-dark-brown">
                <li><Link href="/health" className="hover:text-charcoal">Health & Safety</Link></li>
                <li><Link href="/analytics" className="hover:text-charcoal">Historical Analytics</Link></li>
                <li><Link href="/about" className="hover:text-charcoal">Methodology & API</Link></li>
                <li><Link href="/about#sources" className="hover:text-charcoal">Data Sources</Link></li>
              </ul>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <h4 className="section-eyebrow mb-4">Transparency</h4>
              <p className="text-xs leading-relaxed text-warm-gray">
                ATMOSIQ clearly distinguishes observed telemetry, reanalysis,
                weather forecasts, ML estimates, and reference verification
                data. Health exposure estimates are informational and not
                medical diagnoses.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-border-beige pt-7 text-xs text-warm-gray sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} ATMOSIQ Environmental Intelligence Platform.</p>
          <p>
            CPCB NAQI Methodology · Open-Meteo / CAMS · OpenAQ · NASA FIRMS Ready
          </p>
        </div>
      </div>
    </footer>
  );
}
