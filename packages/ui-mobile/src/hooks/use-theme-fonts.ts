import {
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
} from "@expo-google-fonts/outfit";
import {
  Figtree_400Regular,
  Figtree_500Medium,
  Figtree_600SemiBold,
  Figtree_700Bold,
} from "@expo-google-fonts/figtree";
import {
  Geist_400Regular,
  Geist_500Medium,
  Geist_600SemiBold,
  Geist_700Bold,
} from "@expo-google-fonts/geist";
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";
import {
  JetBrainsMono_400Regular,
  JetBrainsMono_500Medium,
  JetBrainsMono_600SemiBold,
  JetBrainsMono_700Bold,
} from "@expo-google-fonts/jetbrains-mono";
import {
  NotoSans_400Regular,
  NotoSans_500Medium,
  NotoSans_600SemiBold,
  NotoSans_700Bold,
} from "@expo-google-fonts/noto-sans";
import {
  PlayfairDisplay_400Regular,
  PlayfairDisplay_500Medium,
  PlayfairDisplay_600SemiBold,
  PlayfairDisplay_700Bold,
} from "@expo-google-fonts/playfair-display";
import { useFonts } from "expo-font";
import { themePreset } from "@repo/theme";
import type { NativeFontLoader } from "@repo/theme";

export type UseThemeFontsResult = {
  fontsLoaded: boolean;
  fontError: Error | null;
};

const fontLoaderMaps: Record<
  NativeFontLoader,
  Record<string, import("expo-font").FontSource>
> = {
  "expo-google-fonts-inter": {
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  },
  "expo-google-fonts-geist": {
    Geist_400Regular,
    Geist_500Medium,
    Geist_600SemiBold,
    Geist_700Bold,
  },
  "expo-google-fonts-figtree": {
    Figtree_400Regular,
    Figtree_500Medium,
    Figtree_600SemiBold,
    Figtree_700Bold,
  },
  "expo-google-fonts-jetbrains-mono": {
    JetBrainsMono_400Regular,
    JetBrainsMono_500Medium,
    JetBrainsMono_600SemiBold,
    JetBrainsMono_700Bold,
  },
  "expo-google-fonts-noto-sans": {
    NotoSans_400Regular,
    NotoSans_500Medium,
    NotoSans_600SemiBold,
    NotoSans_700Bold,
  },
  "expo-google-fonts-outfit": {
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
    Outfit_700Bold,
  },
  "expo-google-fonts-playfair-display": {
    PlayfairDisplay_400Regular,
    PlayfairDisplay_500Medium,
    PlayfairDisplay_600SemiBold,
    PlayfairDisplay_700Bold,
  },
};

function buildFontMap(): Record<string, import("expo-font").FontSource> {
  const loaders = new Set<NativeFontLoader>();
  if (themePreset.fonts.nativeFontLoader) {
    loaders.add(themePreset.fonts.nativeFontLoader);
  }
  if (themePreset.fonts.nativeHeadingFontLoader) {
    loaders.add(themePreset.fonts.nativeHeadingFontLoader);
  }

  const merged: Record<string, import("expo-font").FontSource> = {};
  for (const loader of loaders) {
    Object.assign(merged, fontLoaderMaps[loader]);
  }
  return merged;
}

/**
 * Loads native font files for the active `@repo/theme` preset.
 * Requires `bun run theme:build` so `themePreset` is available from dist.
 */
export function useThemeFonts(): UseThemeFontsResult {
  const hasLoader =
    themePreset.fonts.nativeFontLoader ||
    themePreset.fonts.nativeHeadingFontLoader;

  const fontMap = hasLoader ? buildFontMap() : {};
  const [fontsLoaded, fontError] = useFonts(fontMap);

  if (!hasLoader) {
    return { fontsLoaded: true, fontError: null };
  }

  return {
    fontsLoaded,
    fontError: fontError ?? null,
  };
}
