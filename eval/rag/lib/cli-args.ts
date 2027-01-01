export type RunCliArgs = {
  retrievalOnly: boolean
  mock: boolean
  reportOnly: boolean
  datasetPath?: string
  resultsPath?: string
  judgeProvider?: string
  answerProvider?: string
  concurrency: number
}

function readFlagValue(
  token: string,
  inlinePrefix: string,
  argv: string[],
  index: number
): { value: string; nextIndex: number } | null {
  if (token === inlinePrefix && argv[index + 1]) {
    return { value: argv[index + 1], nextIndex: index + 1 }
  }
  if (token.startsWith(`${inlinePrefix}=`)) {
    const value = token.slice(inlinePrefix.length + 1).trim()
    if (value) {
      return { value, nextIndex: index }
    }
  }
  return null
}

function applyBooleanFlag(args: RunCliArgs, token: string): boolean {
  if (token === "--retrieval-only") {
    args.retrievalOnly = true
    return true
  }
  if (token === "--mock") {
    args.mock = true
    return true
  }
  if (token === "--report-only") {
    args.reportOnly = true
    return true
  }
  return false
}

function applyPathFlag(
  args: RunCliArgs,
  token: string,
  argv: string[],
  index: number
): number | null {
  if (token === "--dataset" && argv[index + 1]) {
    args.datasetPath = argv[index + 1]
    return index + 1
  }
  if (token === "--results" && argv[index + 1]) {
    args.resultsPath = argv[index + 1]
    return index + 1
  }
  return null
}

function applyProviderFlag(
  args: RunCliArgs,
  token: string,
  argv: string[],
  index: number,
  field: "judgeProvider" | "answerProvider",
  inlinePrefix: string
): number | null {
  if (token === inlinePrefix || token.startsWith(`${inlinePrefix}=`)) {
    const parsed = readFlagValue(token, inlinePrefix, argv, index)
    if (parsed) {
      args[field] = parsed.value
      return parsed.nextIndex
    }
  }
  return null
}

function applyConcurrencyFlag(
  args: RunCliArgs,
  token: string,
  argv: string[],
  index: number
): number | null {
  if (token === "--concurrency" && argv[index + 1]) {
    args.concurrency = Number(argv[index + 1]) || 3
    return index + 1
  }
  return null
}

export function parseRunArgs(argv: string[]): RunCliArgs {
  const args: RunCliArgs = {
    retrievalOnly: false,
    mock: false,
    reportOnly: false,
    concurrency: 3,
  }

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index]
    if (!token) {
      continue
    }
    if (applyBooleanFlag(args, token)) {
      continue
    }

    const pathIndex = applyPathFlag(args, token, argv, index)
    if (pathIndex !== null) {
      index = pathIndex
      continue
    }

    const judgeIndex = applyProviderFlag(
      args,
      token,
      argv,
      index,
      "judgeProvider",
      "--judge-provider"
    )
    if (judgeIndex !== null) {
      index = judgeIndex
      continue
    }

    const answerIndex = applyProviderFlag(
      args,
      token,
      argv,
      index,
      "answerProvider",
      "--answer-provider"
    )
    if (answerIndex !== null) {
      index = answerIndex
      continue
    }

    const concurrencyIndex = applyConcurrencyFlag(args, token, argv, index)
    if (concurrencyIndex !== null) {
      index = concurrencyIndex
    }
  }

  return args
}
