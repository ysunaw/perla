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
          DEFAULT: "#F5F0FF",
          50: "#FDFBF7",
          100: "#F4EEFF",
          200: "#E6DAFA",
          300: "#D2BEF7",
          400: "#B798F2",
        },
        lavender: {
          DEFAULT: "#7251FF",
          500: "#8567FF",
          600: "#7251FF",
          700: "#5C3CE6",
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
      },
      backgroundImage: {
        "pearl-mist":
          "linear-gradient(135deg, #FFDDF0 0%, #E3D1FF 48%, #CBEBFF 100%)",
        "pearl-blush":
          "linear-gradient(135deg, #FFE4D4 0%, #FFD9EE 52%, #E5D6FF 100%)",
        "iris-grad":
          "linear-gradient(135deg, #7251FF 0%, #A965F7 55%, #F06EA6 100%)",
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
