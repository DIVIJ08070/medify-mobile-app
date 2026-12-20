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

/** Minimum touch target (Apple HIG 44pt, Material 48dp). */
export const HIT = 48;
