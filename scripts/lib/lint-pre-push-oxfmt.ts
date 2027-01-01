/** Oxlint argv for `lint:fast` (keep in sync with root package.json). */
export const OXLINT_LINT_FAST_ARGS = ['oxlint', '--deny-warnings', '.'] as const;

export function workingTreeHasChanges(porcelain: string): boolean {
  return porcelain.trim().length > 0;
}

export const OXFMT_DIRTY_TREE_HINT =
  'Review the diff, commit the formatting changes, then push again (e.g. bun run format && git add -A && git commit -m "style: oxfmt").';