import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
    "./hooks/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ivory: "#F5F0E7",
        beige: "#EDE5D8",
        sand: "#E5DAC9",
        "sand-accent": "#D6C5AC",
        taupe: "#B5A38A",
        "taupe-hover": "#A38E73",
        "muted-brown": "#8C7863",
        "dark-brown": "#574838",
        charcoal: "#302B25",
        "warm-gray": "#82786B",
        cream: "#FAF7F0",
        "border-beige": "#DED4C5",
        "border-btn": "#CFC1AE",
        // Reserved strictly for official AQI health status indicators
        "aqi-good": "#2E7D32",
        "aqi-satisfactory": "#7CB342",
        "aqi-moderate": "#C99A00",
        "aqi-poor": "#D86C1F",
        "aqi-very-poor": "#C62828",
        "aqi-severe": "#7A1216",
      },
      fontFamily: {
        serif: ["var(--font-playfair)", "Playfair Display", "Cormorant Garamond", "Georgia", "serif"],
        display: ["var(--font-cormorant)", "Cormorant Garamond", "Playfair Display", "Georgia", "serif"],
        sans: ["var(--font-inter)", "Inter", "Manrope", "system-ui", "sans-serif"],
        alt: ["var(--font-manrope)", "Manrope", "Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        warm: "0 8px 30px -12px rgba(87, 72, 56, 0.10), 0 2px 8px -2px rgba(87, 72, 56, 0.05)",
        "warm-lg": "0 18px 48px -18px rgba(87, 72, 56, 0.14), 0 4px 12px -4px rgba(87, 72, 56, 0.06)",
        "warm-sm": "0 2px 10px -2px rgba(87, 72, 56, 0.06)",
      },
      borderRadius: {
        editorial: "1.25rem",
      },
      backgroundImage: {
        "ivory-subtle": "linear-gradient(180deg, #F5F0E7 0%, #EDE5D8 100%)",
      },
    },
  },
  plugins: [],
};

export default config;
