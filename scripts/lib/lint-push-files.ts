const DEFAULT_EXCLUDED_PREFIXES = ['graphify-out/', '.agents/', '.cursor/', 'template-kit/', 'scripts/archive/'];
const WHITELISTED_DOT_PREFIXES = ['.codex/'];
const LINT_EXTENSIONS = new Set(['js', 'jsx', 'ts', 'tsx', 'mjs', 'cjs', 'md', 'mdc', 'toml']);
const OXLINT_EXTENSIONS = new Set(['js', 'jsx', 'ts', 'tsx', 'mjs', 'cjs']);

export type LintPushFilesOptions = {
  excludedPrefixes?: string[];
  ignorePatterns?: string[];
};

function normalizeRelativePath(filePath: string): string {
  return filePath.replace(/\\/g, '/');
}

export function isDotPathAllowed(relativePath: string): boolean {
  if (!relativePath.startsWith('.')) {
    return true;
  }
  return WHITELISTED_DOT_PREFIXES.some((prefix) => relativePath.startsWith(prefix));
}

export function matchesIgnorePattern(relativePath: string, ignorePatterns: string[]): boolean {
  for (const pattern of ignorePatterns) {
    const normalized = pattern.replace(/^\*\*\//, '').replace(/\/\*\*$/, '/');
    if (pattern.endsWith('/') && relativePath.startsWith(normalized)) {
      return true;
    }
    if (pattern.includes('*')) {
      continue;
    }
    if (relativePath === pattern || relativePath.startsWith(`${pattern}/`)) {
      return true;
    }
  }
  return false;
}

function hasLintableExtension(relativePath: string): boolean {
  const extension = relativePath.split('.').pop()?.toLowerCase();
  return Boolean(extension && LINT_EXTENSIONS.has(extension));
}

function isExcludedPath(relativePath: string, excludedPrefixes: string[]): boolean {
  return excludedPrefixes.some((prefix) => relativePath.startsWith(prefix));
}

export function shouldLintPushFile(relativePath: string, options: LintPushFilesOptions = {}): boolean {
  const path = normalizeRelativePath(relativePath);
  if (!path || path.endsWith('.d.ts') || !isDotPathAllowed(path)) {
    return false;
  }

  const excludedPrefixes = options.excludedPrefixes ?? DEFAULT_EXCLUDED_PREFIXES;
  const ignorePatterns = options.ignorePatterns ?? [];

  return (
    !isExcludedPath(path, excludedPrefixes) &&
    hasLintableExtension(path) &&
    !matchesIgnorePattern(path, ignorePatterns)
  );
}

export function partitionPushFiles(
  files: string[],
  options: LintPushFilesOptions = {},
): {
  oxfmt: string[];
  oxlint: string[];
} {
  const oxfmt: string[] = [];
  const oxlint: string[] = [];

  for (const file of files) {
    const path = normalizeRelativePath(file);
    if (!shouldLintPushFile(path, options)) {
      continue;
    }
    oxfmt.push(file);
    const extension = path.split('.').pop()?.toLowerCase();
    if (extension && OXLINT_EXTENSIONS.has(extension)) {
      oxlint.push(file);
    }
  }

  return { oxfmt, oxlint };
}

export function isReleaseBranchRef(remoteRef: string): boolean {
  const ref = remoteRef.trim();
  return ref === 'refs/heads/master' || ref === 'refs/heads/main';
}