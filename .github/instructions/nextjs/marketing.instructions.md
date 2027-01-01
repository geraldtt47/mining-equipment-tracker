---
name: Next.js marketing app
description: Next.js marketing — CMS-ready content layer, public landing, SEO (Payload later)
applyTo: apps/marketing/**
---

# Marketing app (apps/marketing)

## Role

- Public SEO: landing, pricing, legal (blog/CMS deferred — Payload later per DDA)
- Link to product PWA via `NEXT_PUBLIC_PRODUCT_APP_URL` (not `apps/dashboard` in ConMon)

## Building with Next.js (now)

Use a **component-driven** split so a future CMS is a **data-source change**, not a hunt through JSX.

1. **Isolate copy and assets** — Do not embed marketing strings, image filenames, or link destinations inside complex layout JSX. Components hold structure, styling, and motion only.
2. **Local config layer** — Store text, feature lists, pricing rows, and asset keys in `apps/marketing/src/content/` (typed `.ts` exports preferred; split by page or domain when files grow). Reference: `landing.ts`.
3. **Asset indirection** — Static files live under `apps/marketing/public/landing/`. Resolve public URLs via `apps/marketing/src/lib/landing-assets.ts` (or equivalent), not repeated `/landing/...` literals in components.
4. **Feed data via props** — The page composer (`landing-page.tsx`) assembles sections. Import from `@/content/*` at the composer or section root, or pass typed slices as props when boundaries should stay explicit. Sections stay presentation-only.
5. **CMS transition (later)** — When Payload or another headless CMS is enabled, replace **only** the loader that maps API/CMS fields into the same typed shapes. Do not rewrite section markup. OpenDesign HTML under `prototype/web/screens/` is design reference, not runtime copy.

### Do / Don't

**Don't** — headline and paths inline in layout:

```tsx
<h1>Monitor the condition of the equipment…</h1>
<Image src="/landing/assets/images/conmon-hero-plant.jpg" alt="…" />
```

**Do** — content module + asset helper:

```tsx
import { heroContent } from "@/content/landing";
import { landingAssetPath } from "@/lib/landing-assets";

<h1>{heroContent.title}</h1>
<Image src={landingAssetPath(heroContent.heroImageFile)} alt={heroContent.heroImageAlt} />
```

### Data boundaries

- No `@repo/database`, `@prisma/client`, or direct DB access in `apps/marketing` — presentation only until CMS phase.
- Blog, shop, and Payload admin remain future work per DDA; the content layer pattern applies from day one.

## Split topology

- Authenticated product UI lives in `apps/web` (Vite PWA)
- Dev: `bun run marketing:dev` → http://localhost:3002

React Bits motion primitives: [docs/manual/react-bits.md](../../docs/manual/react-bits.md).

Follow `code-standards` and `dda-architecture`.
