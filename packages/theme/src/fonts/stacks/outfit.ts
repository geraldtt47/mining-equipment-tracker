import type { FontStack } from "../../types/font-stack";
import { systemMono } from "../system-mono";

/** Outfit sans — web Fontsource + Expo Google Fonts. */
export const outfitStack: FontStack = {
  sans: ["Outfit Variable", "sans-serif"],
  sansCss: "'Outfit Variable', sans-serif",
  headingCss: "var(--font-sans)",
  webFontImport: "@fontsource-variable/outfit",
  nativeFontLoader: "expo-google-fonts-outfit",
  ...systemMono,
};
