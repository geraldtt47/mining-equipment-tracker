const UNICODE_FRAMES = [
  "⠋",
  "⠙",
  "⠹",
  "⠸",
  "⠼",
  "⠴",
  "⠦",
  "⠧",
  "⠇",
  "⠏",
] as const
const ASCII_FRAMES = ["|", "/", "-", "\\"] as const

const SPINNER_INTERVAL_MS = 80

export function isInteractiveProgressEnabled(): boolean {
  if (
    process.env.RAG_EVAL_QUIET === "1" ||
    process.env.RAG_EVAL_QUIET === "true"
  ) {
    return false
  }
  if (process.env.CI === "true" || process.env.CI === "1") {
    return false
  }
  return Boolean(process.stdout.isTTY)
}

export function formatProgressBar(
  current: number,
  total: number,
  width = 20
): string {
  if (total <= 0) {
    return "░".repeat(width)
  }
  const ratio = Math.min(1, Math.max(0, current / total))
  const filled = Math.round(ratio * width)
  return `${"█".repeat(filled)}${"░".repeat(Math.max(0, width - filled))}`
}

export function truncateForTerminal(text: string, maxLength = 44): string {
  const oneLine = text.replace(/\s+/g, " ").trim()
  if (oneLine.length <= maxLength) {
    return oneLine
  }
  return `${oneLine.slice(0, maxLength - 1)}…`
}

export type RagEvalCliProgress = {
  beginSpinner(message: string): void
  setSpinnerMessage(message: string): void
  updateCollection(index: number, total: number, question: string): void
  updateEvaluation(current: number, total: number): void
  endSpinner(): void
  log(message: string): void
}

export function createRagEvalProgress(options?: {
  useUnicode?: boolean
}): RagEvalCliProgress {
  const interactive = isInteractiveProgressEnabled()
  const frames = options?.useUnicode === false ? ASCII_FRAMES : UNICODE_FRAMES
  let frameIndex = 0
  let spinnerMessage = ""
  let timer: ReturnType<typeof setInterval> | null = null

  const renderSpinner = () => {
    if (!interactive || !spinnerMessage) {
      return
    }
    const frame = frames[frameIndex % frames.length]
    frameIndex += 1
    process.stdout.write(`\r ${frame} ${spinnerMessage}`)
  }

  const beginSpinner = (message: string) => {
    spinnerMessage = message
    if (!interactive) {
      console.log(message)
      return
    }
    if (timer) {
      clearInterval(timer)
    }
    renderSpinner()
    timer = setInterval(renderSpinner, SPINNER_INTERVAL_MS)
  }

  const setSpinnerMessage = (message: string) => {
    spinnerMessage = message
    if (!interactive) {
      return
    }
    renderSpinner()
  }

  const endSpinner = () => {
    if (timer) {
      clearInterval(timer)
      timer = null
    }
    if (interactive) {
      process.stdout.write("\r\x1b[K")
    }
  }

  const log = (message: string) => {
    endSpinner()
    console.log(message)
  }

  const updateCollection = (index: number, total: number, question: string) => {
    const bar = formatProgressBar(index, total)
    const percent = total > 0 ? Math.round((index / total) * 100) : 0
    const preview = truncateForTerminal(question)
    setSpinnerMessage(
      `Retrieve + answer  [${bar}] ${index}/${total} (${percent}%)  ${preview}`
    )
  }

  const updateEvaluation = (current: number, total: number) => {
    const bar = formatProgressBar(current, total)
    const percent = total > 0 ? Math.round((current / total) * 100) : 0
    setSpinnerMessage(
      `Judge metrics      [${bar}] ${current}/${total} (${percent}%)`
    )
  }

  return {
    beginSpinner,
    setSpinnerMessage,
    updateCollection,
    updateEvaluation,
    endSpinner,
    log,
  }
}
