# @repo/storybook

Web + desktop UI catalog for `@repo/ui` and `@repo/theme`.

## Prerequisites

```bash
bun run theme:build
```

## Dev

```bash
bun run dev
# or from repo root: bun run storybook:dev
```

Open http://localhost:6006

## Stories

- Co-located: `packages/ui/src/**/*.stories.tsx`
- App runner: `apps/storybook/stories/**/*.stories.tsx`

## Static build

```bash
bun run build
```

Output: `apps/storybook/storybook-static/` (gitignored).
