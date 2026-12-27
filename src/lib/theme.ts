/** Brand tokens shared with the website (same colours and type families). */
import { Platform } from "react-native";

export const colors = {
  canvas: "#faf7f2",
  paper: "#ffffff",
  sand: "#f2ece2",
  line: "#e6dfd3",
  ink: "#16211d",
  inkSoft: "#3b4641",
  muted: "#5f6a64",

  crimson50: "#fdf1f3",
  crimson100: "#fadde2",
  crimson200: "#f3b8c4",
  crimson500: "#c8143a",
  crimson600: "#a90f30",
  crimson700: "#8a0c27",
  crimson800: "#740a22",
  crimson900: "#4a0715",

  saffron100: "#fdebd9",
  saffron500: "#e8771f",
  saffron700: "#a94f0e",

  leaf50: "#eef7f0",
  leaf100: "#d8eedd",
  leaf500: "#2f8a4a",
  leaf700: "#1d5e31",

  night: "#101815",
} as const;

export const fonts = {
  display: "Fraunces_600SemiBold",
  displayMedium: "Fraunces_500Medium",
  body: "PlusJakartaSans_400Regular",
  bodyMedium: "PlusJakartaSans_500Medium",
  bodySemi: "PlusJakartaSans_600SemiBold",
  bodyBold: "PlusJakartaSans_700Bold",
  gujarati: "NotoSerifGujarati_700Bold",
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;
export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 } as const;

/** Soft card shadow that looks the same on iOS, Android and web. */
export const shadow = Platform.select({
  web: { boxShadow: "0 1px 2px rgba(22,33,29,0.05), 0 8px 24px -12px rgba(22,33,29,0.18)" },
  default: { boxShadow: "0px 1px 2px rgba(22,33,29,0.05), 0px 8px 24px -12px rgba(22,33,29,0.18)" },
}) as object;

/** Deeper, layered shadows for floating cards and the primary button glow. */
export const elevation = {
  card: { boxShadow: "0px 1px 2px rgba(22,33,29,0.04), 0px 6px 20px -8px rgba(22,33,29,0.14)" },
  raised: { boxShadow: "0px 2px 4px rgba(22,33,29,0.06), 0px 18px 40px -16px rgba(22,33,29,0.32)" },
  glow: { boxShadow: "0px 10px 24px -10px rgba(169,15,48,0.65)" },
} as const;

/** The brand gradient used on headers and the primary hero surfaces. */
export const gradients = {
  crimson: ["#8f0d2b", "#b3133a", "#c8143a"] as const,
  night: ["rgba(16,24,21,0)", "rgba(16,24,21,0.55)", "rgba(16,24,21,0.92)"] as const,
};

/** Minimum touch target (Apple HIG 44pt, Material 48dp). */
export const HIT = 48;
