export type NativeFontLoader =
  | "expo-google-fonts-inter"
  | "expo-google-fonts-geist"
  | "expo-google-fonts-figtree"
  | "expo-google-fonts-jetbrains-mono"
  | "expo-google-fonts-noto-sans"
  | "expo-google-fonts-outfit"
  | "expo-google-fonts-playfair-display";

export type FontStack = {
  sans: string[];
  mono: string[];
  sansCss: string;
  monoCss: string;
  /** Heading stack; may be a concrete family or `var(--font-sans|mono)`. */
  headingCss?: string;
  /** Single Fontsource package for web `@import`. */
  webFontImport?: string;
  /** Multiple Fontsource packages when preset needs more than one web font. */
  webFontImports?: string[];
  /** Native font loading strategy for Expo body/sans stack. */
  nativeFontLoader?: NativeFontLoader;
  /** Native font loading for heading stack (e.g. dual-heading stacks). */
  nativeHeadingFontLoader?: NativeFontLoader;
};
