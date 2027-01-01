import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const cssDir = join(scriptDir, ".preset-css");
const presetsDir = join(scriptDir, "..", "src", "presets");

const COLOR_KEYS = [
  "background",
  "foreground",
  "card",
  "card-foreground",
  "popover",
  "popover-foreground",
  "primary",
  "primary-foreground",
  "secondary",
  "secondary-foreground",
  "muted",
  "muted-foreground",
  "accent",
  "accent-foreground",
  "destructive",
  "border",
  "input",
  "ring",
  "chart-1",
  "chart-2",
  "chart-3",
  "chart-4",
  "chart-5",
  "sidebar",
  "sidebar-foreground",
  "sidebar-primary",
  "sidebar-primary-foreground",
  "sidebar-accent",
  "sidebar-accent-foreground",
  "sidebar-border",
  "sidebar-ring",
] as const;

const PRESET_DESCRIPTIONS: Record<string, string> = {
  vega: "Classic shadcn look — Inter sans",
  nova: "Compact spacing — Geist sans",
  maia: "Soft and rounded — Figtree sans",
  lyra: "Boxy and sharp — JetBrains Mono",
  mira: "Dense interfaces — Inter sans",
  luma: "Soft, generous spacing — Inter sans",
  sera: "Editorial typography — Noto Sans + Playfair Display",
  rhea: "Compact Luma variant — Inter sans",
};

type FontConfig = {
  sans: string[];
  mono: string[];
  sansCss: string;
  monoCss: string;
  headingCss?: string;
  webFontImports: string[];
  nativeFontLoader?: string;
  nativeHeadingFontLoader?: string;
};

function parseBlock(css: string, selector: string): Record<string, string> {
  const pattern = new RegExp(
    `${selector.replace(".", "\\.")}\\s*\\{([^}]+)\\}`,
    "s",
  );
  const match = css.match(pattern);
  if (!match) return {};
  const vars: Record<string, string> = {};
  for (const line of match[1].split("\n")) {
    const varMatch = line.match(/^\s*--([a-z0-9-]+):\s*(.+?);\s*$/);
    if (varMatch) vars[varMatch[1]] = varMatch[2];
  }
  return vars;
}

function parseThemeBlock(css: string): Record<string, string> {
  const match = css.match(/@theme inline\s*\{([^}]+)\}/s);
  if (!match) return {};
  const vars: Record<string, string> = {};
  for (const line of match[1].split("\n")) {
    const varMatch = line.match(/^\s*--([a-z0-9-]+):\s*(.+?);\s*$/);
    if (varMatch) vars[varMatch[1]] = varMatch[2];
  }
  return vars;
}

function parseFontImports(css: string): string[] {
  const imports: string[] = [];
  const re = /@import\s+"(@fontsource[^"]+)";/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(css)) !== null) {
    const pkg = match[1];
    if (!imports.includes(pkg)) imports.push(pkg);
  }
  return imports;
}

function fontFamilyFromCss(cssValue: string): string[] {
  const cleaned = cssValue.replace(/['"]/g, "");
  return cleaned
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

function fontPackageToNativeLoader(pkg: string): string | undefined {
  const slug = pkg.replace("@fontsource-variable/", "");
  const map: Record<string, string> = {
    inter: "expo-google-fonts-inter",
    geist: "expo-google-fonts-geist",
    figtree: "expo-google-fonts-figtree",
    "jetbrains-mono": "expo-google-fonts-jetbrains-mono",
    "noto-sans": "expo-google-fonts-noto-sans",
    "playfair-display": "expo-google-fonts-playfair-display",
    outfit: "expo-google-fonts-outfit",
  };
  return map[slug];
}

function resolveFonts(css: string, theme: Record<string, string>): FontConfig {
  const webFontImports = parseFontImports(css).filter(
    (pkg) => pkg !== "@fontsource-variable/outfit",
  );
  const primaryImport =
    webFontImports[0] ?? "@fontsource-variable/inter";

  const monoFromTheme = theme["font-mono"];
  const sansFromTheme = theme["font-sans"];

  const sansCss =
    sansFromTheme ??
    monoFromTheme ??
    "'Inter Variable', sans-serif";
  const monoCss =
    monoFromTheme ?? "ui-monospace, SFMono-Regular, Menlo, monospace";
  const headingCss = theme["font-heading"];

  const sans = fontFamilyFromCss(sansCss);
  const mono = fontFamilyFromCss(monoCss);

  const nativeFontLoader = fontPackageToNativeLoader(primaryImport);

  let nativeHeadingFontLoader: string | undefined;
  if (headingCss && !headingCss.includes("var(--font")) {
    if (headingCss.includes("Playfair")) {
      nativeHeadingFontLoader = "expo-google-fonts-playfair-display";
    } else {
      const headingPkg = webFontImports.find((pkg) =>
        headingCss.toLowerCase().includes(pkg.split("/")[1].replace(/-/g, " ")),
      );
      if (headingPkg) {
        nativeHeadingFontLoader = fontPackageToNativeLoader(headingPkg);
      }
    }
  }

  return {
    sans,
    mono,
    sansCss,
    monoCss,
    headingCss:
      headingCss && !headingCss.includes("var(--font)")
        ? headingCss
        : undefined,
    webFontImports: webFontImports.length > 0 ? webFontImports : [primaryImport],
    nativeFontLoader,
    nativeHeadingFontLoader,
  };
}

function formatObject(
  obj: Record<string, string>,
  indent: string,
): string {
  return Object.entries(obj)
    .map(([key, value]) => {
      const keyStr = key.includes("-") ? `"${key}"` : key;
      return `${indent}${keyStr}: ${JSON.stringify(value)},`;
    })
    .join("\n");
}

function generatePresetFile(name: string, css: string): string {
  const light = parseBlock(css, ":root");
  const dark = parseBlock(css, ".dark");

  const radiusMatch = light.radius?.match(/^([\d.]+)rem$/);
  const baseRem = radiusMatch ? Number(radiusMatch[1]) : 0.625;

  const lightColors: Record<string, string> = {};
  const darkColors: Record<string, string> = {};
  for (const key of COLOR_KEYS) {
    if (light[key]) lightColors[key] = light[key];
    if (dark[key]) darkColors[key] = dark[key];
  }

  const exportName = `${name}ThemePreset`;
  const description = PRESET_DESCRIPTIONS[name] ?? name;

  return `import { fontStacks } from "../fonts";
import type { ThemePreset } from "../types";

/** ${description} (ShadCN official tokens). */
export const ${exportName}: ThemePreset = {
  name: ${JSON.stringify(name)},
  radius: {
    baseRem: ${baseRem},
    none: 0,
    sm: 0,
    md: 0,
    lg: 0,
    xl: 0,
  },
  fonts: fontStacks.outfit,
  colors: {
    light: {
${formatObject(lightColors, "      ")}
    },
    dark: {
${formatObject(darkColors, "      ")}
    },
  },
};
`;
}

const files = readdirSync(cssDir).filter((file) => file.endsWith(".css"));
for (const file of files) {
  const name = file.replace(".css", "");
  const css = readFileSync(join(cssDir, file), "utf8");
  const output = generatePresetFile(name, css);
  writeFileSync(join(presetsDir, `${name}.ts`), output);
  console.log(`Generated ${name}.ts`);
}
