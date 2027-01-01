function colorEnabled(): boolean {
  if (process.env.NO_COLOR !== undefined && process.env.NO_COLOR !== "") {
    return false;
  }
  if (process.env.CI === "true" || process.env.CI === "1") {
    return false;
  }
  return true;
}

function wrap(code: string, text: string): string {
  if (!colorEnabled()) {
    return text;
  }
  return `\u001b[${code}m${text}\u001b[0m`;
}

export function green(text: string): string {
  return wrap("32", text);
}

export function red(text: string): string {
  return wrap("31", text);
}

export function statusOk(label: string, detail: string): string {
  return `${green(label)} ${detail}`;
}

export function statusFail(label: string, detail: string): string {
  return `${red(label)} ${detail}`;
}
