import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const marketingDir = path.dirname(fileURLToPath(import.meta.url));
const monorepoRoot = path.join(marketingDir, "../..");

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: monorepoRoot,
  transpilePackages: ["@repo/ui", "@repo/theme"],
};

export default nextConfig;
