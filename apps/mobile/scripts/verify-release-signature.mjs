#!/usr/bin/env node

import { existsSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

import { mobileRoot } from "./load-mobile-env.mjs";

const aabPath = join(
  mobileRoot,
  "android/app/build/outputs/bundle/release/app-release.aab",
);

if (!existsSync(aabPath)) {
  console.error(
    `Release AAB not found. Build first:\n  bun run build:aab\n\nExpected: ${aabPath}`,
  );
  process.exit(1);
}

const result = spawnSync("keytool", ["-printcert", "-jarfile", aabPath], {
  stdio: "inherit",
  cwd: mobileRoot,
});

process.exit(result.status ?? 1);
