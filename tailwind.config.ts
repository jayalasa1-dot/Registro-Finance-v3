import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "system-ui", "sans-serif"],
      },
      colors: {
        background: "#F1EADB",
        ivory: "#F1EADB",
        card: "rgba(255, 252, 245, 0.72)",
        foreground: "#111111",
        muted: "#57534A",
        border: "rgba(17, 17, 17, 0.12)",
        accent: { DEFAULT: "#00C2B5", soft: "rgba(0, 194, 181, 0.16)", foreground: "#111111" },
        success: { DEFAULT: "#0D9488", light: "rgba(0, 194, 181, 0.14)", dark: "#0F766E" },
        danger: { DEFAULT: "#DC2626", light: "rgba(239, 68, 68, 0.12)", dark: "#B91C1C" },
        info: { DEFAULT: "#00C2B5", light: "rgba(0, 194, 181, 0.16)", dark: "#111111" },
        warning: { DEFAULT: "#D97706", light: "rgba(245, 158, 11, 0.14)", dark: "#92400E" },
        primary: { DEFAULT: "#111111", foreground: "#FFFFFF" },
      },
      borderRadius: {
        "2xl": "1rem",
      },
      boxShadow: {
        card: "0 8px 24px -12px rgb(17 17 17 / 0.14), 0 1px 2px 0 rgb(17 17 17 / 0.05)",
        glass: "0 12px 32px -14px rgb(17 17 17 / 0.2), inset 0 1px 0 0 rgb(255 255 255 / 0.7)",
      },
    },
  },
  plugins: [],
};

export default config;
