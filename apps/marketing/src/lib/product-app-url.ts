const DEFAULT_PRODUCT_APP_URL = "http://localhost:5173";

/** Public product PWA URL (apps/web). */
export function getProductAppUrl(): string {
  const configuredUrl = process.env.NEXT_PUBLIC_PRODUCT_APP_URL;
  if (configuredUrl && configuredUrl.length > 0) {
    return configuredUrl.replace(/\/$/, "");
  }
  return DEFAULT_PRODUCT_APP_URL;
}
