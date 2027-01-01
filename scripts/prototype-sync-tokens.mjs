import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const themeDistDir = join(repoRoot, "packages/theme/dist");
const sharedDir = join(repoRoot, "prototype/_shared");

const themeArtifacts = ["vars.css", "brand-tokens.json", "fonts.css"];

function fail(message) {
  console.error(message);
  process.exit(1);
}

for (const fileName of themeArtifacts) {
  const sourcePath = join(themeDistDir, fileName);
  if (!existsSync(sourcePath)) {
    fail(`Missing ${sourcePath}. Run: bun run theme:build`);
  }
}

mkdirSync(sharedDir, { recursive: true });

copyFileSync(join(themeDistDir, "vars.css"), join(sharedDir, "tokens.css"));
copyFileSync(join(themeDistDir, "fonts.css"), join(sharedDir, "fonts.css"));

const brandTokens = readFileSync(join(themeDistDir, "brand-tokens.json"), "utf8");
writeFileSync(join(sharedDir, "tokens.json"), brandTokens);

console.log("Synced prototype/_shared from packages/theme/dist");
