#!/usr/bin/env bun
/**
 * Minimal parity check between AGENTS.md and .github/copilot-instructions.md.
 * Full sync tooling may be expanded later.
 */
import { readFileSync, existsSync } from "node:fs"
import { resolve } from "node:path"

const root = resolve(import.meta.dir, "..")
const agentsPath = resolve(root, "AGENTS.md")
const copilotPath = resolve(root, ".github/copilot-instructions.md")

if (!existsSync(agentsPath) || !existsSync(copilotPath)) {
  console.error("Missing AGENTS.md or .github/copilot-instructions.md")
  process.exit(1)
}

const agents = readFileSync(agentsPath, "utf8")
const copilot = readFileSync(copilotPath, "utf8")

const requiredSnippets = [
  "ConMon",
  "postgres",
  "app.mydomain.com",
  "bun run seed",
]

for (const snippet of requiredSnippets) {
  if (!agents.includes(snippet)) {
    console.error(`AGENTS.md missing expected snippet: ${snippet}`)
    process.exit(1)
  }
  if (!copilot.includes(snippet) && snippet !== "bun run seed") {
    console.warn(`copilot-instructions.md missing snippet: ${snippet}`)
  }
}

console.log("AI docs sync check passed.")
