# README screenshots

The root [README.md](../../../README.md) **Screenshots** section uses PNG captures directly from [apps/marketing/public/landing/](../../../apps/marketing/public/landing/) — the same files referenced by the marketing site (`landing.ts` + `landing-assets.ts`). Do not duplicate PNGs into this folder unless you need README-only assets that are not on the landing page.

## Legacy placeholders

SVG files in this directory (`placeholder-*.svg`) are **legacy** placeholders from before marketing captures landed. They are not linked from README. Safe to delete in a cleanup PR if nothing else references them.

## Adding or updating captures

1. Save new marketing-quality PNGs under `apps/marketing/public/landing/` with stable filenames (update [apps/marketing/src/content/landing.ts](../../../apps/marketing/src/content/landing.ts) when the landing page should show them).
2. Update root README **Screenshots** tables and alt text to match `imageAlt` in `landing.ts`.
3. Capture at **1280×720** or wider when replacing UI shots.

**Local preview:** `bun run marketing:dev` → http://localhost:3002

**Playwright:** For repeatable captures, consider a one-off script under `e2e/` that logs in per role and saves into `apps/marketing/public/landing/` (not required for README-only edits).

## Accessibility

Use alt text that describes the screen and role, not generic labels like “screenshot 1”. Prefer the `imageAlt` strings already defined in `landing.ts`.
