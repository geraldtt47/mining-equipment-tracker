import { readFileSync } from "node:fs"
import { join } from "node:path"
import { isLocalStackEnabled } from "./localstack"
import { loadLocalEnv } from "./load-env"
import { runCommand } from "./run-command"
import { PROJECT_ROOT } from "./project-root"

export type ComposeRunOptions = {
  onFailure?: string
  /** When unset, uses LOCALSTACK_ENABLED from root .env */
  localStackProfile?: boolean
}

function buildComposeArgv(
  args: string[],
  options?: ComposeRunOptions
): string[] {
  const env = loadLocalEnv()
  const useLocalStack = options?.localStackProfile ?? isLocalStackEnabled(env)
  if (!useLocalStack) {
    return args
  }
  return ["--profile", "localstack", ...args]
}

export function assertDockerComposeScript(): void {
  const packageJsonPath = join(PROJECT_ROOT, "package.json")
  const packageJson = JSON.parse(readFileSync(packageJsonPath, "utf8")) as {
    scripts?: Record<string, string>
  }
  if (!packageJson.scripts?.["docker:compose"]) {
    console.error("missing package.json script: docker:compose")
    process.exit(1)
  }
}

export function runCompose(
  args: string[],
  stdio: "inherit" | "pipe" = "inherit",
  options?: ComposeRunOptions
): number {
  assertDockerComposeScript()
  const composeArgs = buildComposeArgv(args, options)
  const result = runCommand(
    "bun",
    ["run", "docker:compose", "--", ...composeArgs],
    {
      cwd: PROJECT_ROOT,
      stdio,
    }
  )
  return result.status ?? 1
}

export function runComposeOrExit(
  args: string[],
  options?: ComposeRunOptions
): void {
  const status = runCompose(args, "inherit", options)
  if (status !== 0) {
    if (options?.onFailure) {
      console.error(options.onFailure)
    }
    process.exit(status)
  }
}
