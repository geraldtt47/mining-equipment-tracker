import type { FontStack } from "./font-stack";

export type ThemeColorMap = Record<string, string>;

export type ThemePreset = {
  name: string;
  radius: {
    baseRem: number;
    none: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
  fonts: FontStack;
  colors: {
    light: ThemeColorMap;
    dark: ThemeColorMap;
  };
};

export type ThemePresetName =
  | "lyra"
  | "nova"
  | "luma"
  | "vega"
  | "maia"
  | "mira"
  | "sera"
  | "rhea";
