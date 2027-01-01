import { existsSync, mkdirSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import sharp from "sharp"

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..")
const brandIconsDir = join(repoRoot, "packages/theme/brand/icons")
const webPublicDir = join(repoRoot, "apps/web/public")
const marketingPublicDir = join(repoRoot, "apps/marketing/public")

const sourceFiles = {
  appIcon: ["app-icon-light.png", "ConMon-Logo-Teal-Cropped.png"],
  favicon: ["favicon-32.png", "ConMon-Favicon-Teal.png"],
  emailLogo: ["ConMon-Logo-Teal-Full.png", "ConMon-Logo-Teal-Cropped.png"],
}

function resolveSource(candidates) {
  for (const fileName of candidates) {
    const filePath = join(brandIconsDir, fileName)
    if (existsSync(filePath)) {
      return filePath
    }
  }
  return null
}

function fail(message) {
  console.error(message)
  process.exit(1)
}

const appIconSource = resolveSource(sourceFiles.appIcon)
const faviconSource = resolveSource(sourceFiles.favicon)
const emailLogoSource = resolveSource(sourceFiles.emailLogo)

if (!appIconSource) {
  fail(
    "Missing app icon source. Add app-icon-light.png or ConMon-Logo-Teal-Cropped.png under packages/theme/brand/icons/"
  )
}

if (!faviconSource) {
  fail(
    "Missing favicon source. Add favicon-32.png or ConMon-Favicon-Teal.png under packages/theme/brand/icons/"
  )
}

mkdirSync(webPublicDir, { recursive: true })
mkdirSync(marketingPublicDir, { recursive: true })

async function writeSquareIcon(
  sourcePath,
  outputName,
  size,
  outputDir = webPublicDir
) {
  const outputPath = join(outputDir, outputName)
  await sharp(sourcePath)
    .resize(size, size, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png({ compressionLevel: 9 })
    .toFile(outputPath)
  const publicLabel =
    outputDir === marketingPublicDir
      ? "apps/marketing/public"
      : "apps/web/public"
  console.log(`Wrote ${publicLabel}/${outputName} (${size}x${size})`)
}

async function writeEmailLogo(sourcePath) {
  const outputPath = join(webPublicDir, "logo-email.png")
  await sharp(sourcePath)
    .resize({ width: 200, withoutEnlargement: true })
    .png({ compressionLevel: 9 })
    .toFile(outputPath)
  console.log("Wrote apps/web/public/logo-email.png (200px wide)")
}

await writeSquareIcon(faviconSource, "favicon.png", 32, webPublicDir)
await writeSquareIcon(faviconSource, "favicon.png", 32, marketingPublicDir)
await writeSquareIcon(appIconSource, "icon-192.png", 192, webPublicDir)
await writeSquareIcon(appIconSource, "icon-512.png", 512, webPublicDir)
await writeSquareIcon(appIconSource, "apple-touch-icon.png", 180, webPublicDir)

if (emailLogoSource) {
  await writeEmailLogo(emailLogoSource)
} else {
  console.warn("Skipped logo-email.png — no full/cropped teal logo found.")
}

console.log("Web brand assets synced.")
