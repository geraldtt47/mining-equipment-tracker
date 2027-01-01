import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const brandIconsDir = join(repoRoot, "packages/theme/brand/icons");
const logoSvgPath = join(repoRoot, "packages/theme/brand/logos/logo-mark.svg");
const mobileAssetsDir = join(repoRoot, "apps/mobile/assets");
const manualLink = "docs/manual/05-theme-and-brand.md";

function fail(message) {
  console.error(message);
  console.error(`\nSee ${manualLink} for brand asset layout.`);
  process.exit(1);
}

if (!existsSync(logoSvgPath)) {
  fail(
    `Logo source missing: packages/theme/brand/logos/logo-mark.svg\nRun theme:build after adding brand assets, or use the template placeholder SVG.`,
  );
}

const logoSvg = readFileSync(logoSvgPath, "utf8");
mkdirSync(mobileAssetsDir, { recursive: true });

const canvas = 1024;
const viewBox = 24;

function whiteMarkSvg(inset) {
  const inner = logoSvg
    .replace(/<svg[^>]*>/, "")
    .replace(/<\/svg>/, "")
    .replace(/stroke="currentColor"/g, 'stroke="#ffffff"');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas}" height="${canvas}" viewBox="0 0 ${canvas} ${canvas}">
  <g transform="translate(${inset} ${inset}) scale(${(canvas - inset * 2) / viewBox})" stroke-width="1.6">
    ${inner}
  </g>
</svg>`;
}

const brandCopies = [
  ["app-icon-light.png", "icon.png"],
  ["adaptive-icon-foreground.png", "android-icon-foreground.png"],
  ["favicon-32.png", "favicon.png"],
];

let copiedAny = false;
for (const [source, target] of brandCopies) {
  const sourcePath = join(brandIconsDir, source);
  if (!existsSync(sourcePath)) {
    continue;
  }
  copyFileSync(sourcePath, join(mobileAssetsDir, target));
  console.log(`Copied ${source} → apps/mobile/assets/${target}`);
  copiedAny = true;
}

const rendered = [
  { name: "icon.png", inset: 80, skipIfCopied: true },
  { name: "android-icon-foreground.png", inset: 120, skipIfCopied: true },
  { name: "favicon.png", inset: 200, size: 32 },
  { name: "splash-icon.png", inset: 260 },
  { name: "android-icon-monochrome.png", inset: 150 },
];

for (const icon of rendered) {
  if (icon.skipIfCopied && existsSync(join(mobileAssetsDir, icon.name))) {
    continue;
  }

  const outPath = join(mobileAssetsDir, icon.name);
  const size = icon.size ?? canvas;
  const svg = whiteMarkSvg(icon.inset);
  const pipeline = sharp(Buffer.from(svg)).png({ compressionLevel: 9 });

  if (size !== canvas) {
    await pipeline.resize(size, size).toFile(outPath);
  } else {
    await pipeline.toFile(outPath);
  }

  console.log(`Wrote apps/mobile/assets/${icon.name}`);
}

if (!copiedAny) {
  console.log(
    "Tip: add PNG sources under packages/theme/brand/icons/ for finer control (see manual 05).",
  );
}

console.log("Mobile brand assets synced.");
