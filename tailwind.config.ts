import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        plum: {
          DEFAULT: "#26163E",
          950: "#170C29",
          900: "#26163E",
          800: "#3B245C",
          700: "#573C7E",
          600: "#755A9C",
          400: "#A189C2",
        },
        paper: {
          DEFAULT: "#FDFBF7",
          warm: "#FBF7EF",
          cream: "#FFFDF9",
          line: "#EAE1F4",
        },
        lilac: {
          DEFAULT: "rgb(var(--perla-soft) / <alpha-value>)",
          50: "rgb(var(--perla-soft-50) / <alpha-value>)",
          100: "rgb(var(--perla-soft-100) / <alpha-value>)",
          200: "rgb(var(--perla-soft-200) / <alpha-value>)",
          300: "rgb(var(--perla-soft-300) / <alpha-value>)",
          400: "rgb(var(--perla-soft-400) / <alpha-value>)",
        },
        lavender: {
          DEFAULT: "rgb(var(--perla-accent) / <alpha-value>)",
          500: "rgb(var(--perla-accent-500) / <alpha-value>)",
          600: "rgb(var(--perla-accent) / <alpha-value>)",
          700: "rgb(var(--perla-accent-700) / <alpha-value>)",
        },
        rose: {
          soft: "#FFD9EA",
          ink: "#871E4F",
          accent: "#F06EA6",
        },
        matcha: {
          soft: "#DCF5BD",
          ink: "#254B19",
        },
        peach: {
          soft: "#FFE2D1",
          ink: "#8C3616",
        },
        sky: {
          soft: "#D2EEFF",
          ink: "#124C70",
        },
        butter: {
          soft: "#FFF1B8",
          ink: "#6E4D0D",
        },
      },
      fontFamily: {
        display: ["'Instrument Serif'", "Georgia", "serif"],
        logo: ["'Instrument Serif'", "Georgia", "serif"],
        pearl: ["'Instrument Serif'", "Georgia", "serif"],
        hand: ["'Instrument Serif'", "Georgia", "serif"],
        serif: ["'Instrument Serif'", "Georgia", "serif"],
        sans: ["'Plus Jakarta Sans'", "system-ui", "sans-serif"],
        mono: ["'DM Mono'", "ui-monospace", "monospace"],
        typewriter: ["'Courier Prime'", "'DM Mono'", "ui-monospace", "monospace"],
        handwritten: [
          "var(--perla-font-handwritten, 'Over the Rainbow')",
          "cursive",
        ],
      },
      backgroundImage: {
        "pearl-mist": "var(--perla-mist)",
        "pearl-blush": "var(--perla-blush)",
        "iris-grad": "var(--perla-grad)",
        "soft-mesh":
          "radial-gradient(at 12% 10%, rgba(139, 107, 255, 0.14) 0px, transparent 48%), radial-gradient(at 88% 8%, rgba(240, 110, 166, 0.14) 0px, transparent 46%), radial-gradient(at 82% 88%, rgba(71, 178, 234, 0.13) 0px, transparent 48%), radial-gradient(at 10% 86%, rgba(140, 207, 98, 0.13) 0px, transparent 44%)",
      },
      boxShadow: {
        soft: "0 10px 28px -10px rgba(45, 24, 82, 0.11), 0 2px 6px -2px rgba(45, 24, 82, 0.05)",
        "soft-sm":
          "0 4px 12px -5px rgba(114, 81, 255, 0.15), 0 1px 3px -1px rgba(38, 22, 62, 0.06)",
        "soft-hover":
          "0 16px 36px -12px rgba(114, 81, 255, 0.22), 0 4px 12px -4px rgba(240, 110, 166, 0.12)",
        "soft-glow":
          "0 0 0 3px rgba(114, 81, 255, 0.20), 0 12px 26px -8px rgba(114, 81, 255, 0.24)",
      },
    },
  },
  plugins: [],
};

export default config;
