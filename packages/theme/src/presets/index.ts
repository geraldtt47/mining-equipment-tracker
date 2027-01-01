import { lumaThemePreset } from "./luma";
import { lyraThemePreset } from "./lyra";
import { maiaThemePreset } from "./maia";
import { miraThemePreset } from "./mira";
import { novaThemePreset } from "./nova";
import { rheaThemePreset } from "./rhea";
import { seraThemePreset } from "./sera";
import { vegaThemePreset } from "./vega";
import type { ThemePreset, ThemePresetName } from "../types";

export const themePresets: Record<ThemePresetName, ThemePreset> = {
  lyra: lyraThemePreset,
  nova: novaThemePreset,
  luma: lumaThemePreset,
  vega: vegaThemePreset,
  maia: maiaThemePreset,
  mira: miraThemePreset,
  sera: seraThemePreset,
  rhea: rheaThemePreset,
};

export function resolveThemePreset(name: ThemePresetName): ThemePreset {
  const preset = themePresets[name];
  if (!preset) {
    throw new Error(`Unknown theme preset: ${name}`);
  }
  return preset;
}

export type { ThemePreset, ThemePresetName, ThemeColorMap, NativeFontLoader } from "../types";
