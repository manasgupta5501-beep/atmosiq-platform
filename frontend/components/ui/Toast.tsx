"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useAtmosphere } from "@/hooks/useAtmosphere";

export function ToastHost() {
  const { toast, dismissToast } = useAtmosphere();

  return (
    <div className="pointer-events-none fixed bottom-6 right-6 z-50">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.22 }}
            className="pointer-events-auto flex max-w-sm items-start gap-3 rounded-2xl border border-sand-accent bg-cream px-5 py-4 shadow-warm-lg"
          >
            <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-taupe" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-charcoal">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-warm-gray">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="text-warm-gray transition hover:text-dark-brown"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
