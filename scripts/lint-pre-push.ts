import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { join } from 'node:path';

import { isReleaseBranchRef, partitionPushFiles } from './lib/lint-push-files';
import { OXLINT_LINT_FAST_ARGS, OXFMT_DIRTY_TREE_HINT, workingTreeHasChanges } from './lib/lint-pre-push-oxfmt';

const ZERO_SHA = '0'.repeat(40);

type PushRef = {
  localRef: string;
  localSha: string;
  remoteRef: string;
  remoteSha: string;
};

function run(command: string, args: readonly string[] | string[]): number {
  const result = spawnSync(command, args, { stdio: 'inherit', shell: false });
  return result.status ?? 1;
}

function gitWorkingTreePorcelain(): string {
  const output = spawnSync('git', ['status', '--porcelain'], { encoding: 'utf8' });
  if (output.status !== 0) {
    console.error('lint-pre-push: git status failed');
    process.exit(1);
  }
  return output.stdout;
}

function gitDiffNames(remoteSha: string, localSha: string): string[] {
  const base = remoteSha === ZERO_SHA ? '4b825dc642cb6eb9a060e54bf8d69288fbee4904' : remoteSha;
  const output = spawnSync('git', ['diff', '--name-only', base, localSha], { encoding: 'utf8' });
  if (output.status !== 0) {
    console.error('lint-pre-push: git diff failed');
    process.exit(1);
  }
  return output.stdout
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter(Boolean);
}

function loadOxfmtIgnorePatterns(): string[] {
  try {
    const configPath = join(process.cwd(), '.oxfmtrc.json');
    const raw = readFileSync(configPath, 'utf8');
    const config = JSON.parse(raw) as { ignorePatterns?: string[] };
    return config.ignorePatterns ?? [];
  } catch {
    return [];
  }
}

async function readPushRefsFromStdin(): Promise<PushRef[]> {
  const refs: PushRef[] = [];
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });

  for await (const line of rl) {
    const trimmed = line.trim();
    if (!trimmed) {
      continue;
    }
    const [localRef, localSha, remoteRef, remoteSha] = trimmed.split(/\s+/u);
    if (!localRef || !localSha || !remoteRef || !remoteSha) {
      continue;
    }
    refs.push({ localRef, localSha, remoteRef, remoteSha });
  }

  return refs;
}

function collectChangedFileNames(pushRefs: PushRef[]): string[] {
  const changedFiles = new Set<string>();

  for (const ref of pushRefs) {
    if (ref.localSha === ZERO_SHA) {
      continue;
    }
    for (const file of gitDiffNames(ref.remoteSha, ref.localSha)) {
      changedFiles.add(file);
    }
  }

  return [...changedFiles];
}

function failIfOxfmtLeftDirtyTree(): void {
  if (!workingTreeHasChanges(gitWorkingTreePorcelain())) {
    return;
  }
  console.error('lint-pre-push: oxfmt updated files in your working tree.');
  console.error(OXFMT_DIRTY_TREE_HINT);
  process.exit(1);
}

function runOxfmtCheckWithOptionalFix(paths: string[]): void {
  if (paths.length === 0) {
    return;
  }

  const repoWide = paths.length === 1 && paths[0] === '.';
  const checkArgs = repoWide ? ['oxfmt', '--check', '.'] : ['oxfmt', '--check', ...paths];

  let status = run('bun', checkArgs);
  if (status === 0) {
    return;
  }

  const writeArgs = repoWide ? ['oxfmt', '.'] : ['oxfmt', '--no-error-on-unmatched-pattern', ...paths];

  status = run('bun', writeArgs);
  if (status !== 0) {
    process.exit(status);
  }

  failIfOxfmtLeftDirtyTree();

  status = run('bun', checkArgs);
  if (status !== 0) {
    console.error('lint-pre-push: oxfmt --check still failing after bun oxfmt.');
    process.exit(status);
  }
}

function runScopedChecks(oxfmt: string[], oxlint: string[]): void {
  if (oxfmt.length > 0) {
    runOxfmtCheckWithOptionalFix(oxfmt);
  }

  if (oxlint.length > 0) {
    const status = run('bun', ['oxlint', '--deny-warnings', ...oxlint]);
    if (status !== 0) {
      process.exit(status);
    }
  }
}

function runReleaseBranchLint(): void {
  const fast = run('bun', ['run', 'lint:fast']);
  if (fast === 0) {
    return;
  }

  const oxlintStatus = run('bun', [...OXLINT_LINT_FAST_ARGS]);
  if (oxlintStatus !== 0) {
    process.exit(oxlintStatus);
  }

  runOxfmtCheckWithOptionalFix(['.']);
}

async function main(): Promise<void> {
  if (process.env.SKIP_PREPUSH === '1') {
    return;
  }

  const pushRefs = await readPushRefsFromStdin();
  if (pushRefs.length === 0) {
    return;
  }

  if (pushRefs.some((ref) => isReleaseBranchRef(ref.remoteRef))) {
    runReleaseBranchLint();
    return;
  }

  const ignorePatterns = loadOxfmtIgnorePatterns();
  const { oxfmt, oxlint } = partitionPushFiles(collectChangedFileNames(pushRefs), { ignorePatterns });

  if (oxfmt.length === 0 && oxlint.length === 0) {
    return;
  }

  runScopedChecks(oxfmt, oxlint);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});