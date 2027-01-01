const LANDING_PUBLIC_PREFIX = "/landing";

export function landingAssetPath(relativePath: string): string {
  const normalizedPath = relativePath.replace(/^\//, "");
  return `${LANDING_PUBLIC_PREFIX}/${normalizedPath}`;
}
