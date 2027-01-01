# 19 — Web multi-step forms (Formity + React Hook Form)

## Goal

Ship **typed, navigable multi-step flows** in the Vite web app (and Tauri desktop) without hand-rolling step state machines. **Formity** owns step navigation, accumulated values, branching, and loops; **React Hook Form** owns per-step field state and validation; **Zod** in `@repo/domain-*` + `@repo/shared` owns schemas; **`@repo/ui`** owns field markup (Radix shadcn).

Official docs: [Formity — tutorial](https://formity.app/docs/getting-started/tutorial) · [Using modules](https://formity.app/docs/guides/using-modules)

Cursor rule: [`.cursor/rules/vite-client-multi-step-forms.mdc`](../../.cursor/rules/vite-client-multi-step-forms.mdc)

Single-step forms: [vite-client-forms.mdc](../../.cursor/rules/vite-client-forms.mdc) · [add-section-dialog.tsx](../../apps/web/src/components/sites/add-section-dialog.tsx)

## When to use / when to skip

| Use Formity                                            | Skip (plain RHF)                             |
| ------------------------------------------------------ | -------------------------------------------- |
| 2+ steps with Back/Next or a progress indicator        | One dialog/screen, few fields                |
| Conditional branches (different steps after an answer) | Multi-section layout without step navigation |
| Dynamic or repeating steps (surveys, builders)         | Mobile app (see `mobile-forms.mdc`)          |

## Install

Dependency lives in the **web app only** — presentation layer, same as React Joyride.

```bash
cd apps/web && bun add @formity/react
```

## Architecture

```text
@repo/domain-* + @repo/shared     apps/web
├── stepOneSchema            ├── <feature>-flow.tsx  (Schema + flow + Formity)
├── stepTwoSchema            ├── steps/*.tsx         (optional step components)
└── wizardOutputSchema       └── page route          (layout, progress, onReturn → mutation)
```

- **Formity:** `Flow<Schema>`, `s.Form`, `s.Condition`, `s.Return`, optional `Module` / `s.Loop`.
- **RHF:** One `useForm` per step inside `form.render`.
- **Domains:** All Zod schemas (`.trim()`, `.max()` per form standards). Export `z.infer` types from the owning `@repo/domain-*` package.

## Folder layout

```text
apps/web/src/components/onboarding/
  site-setup-flow.tsx
  steps/
    site-name-step.tsx   # optional when render JSX is large
```

Keep the route thin: e.g. `pages/admin/site-setup-page.tsx` renders layout + `<SiteSetupFlow onComplete={...} />`.

## Building a flow

### 1. Schemas in domain packages

Add per-step schemas and a composed output type under `packages/domains/*` or `@repo/shared` (export from that package's public entry). Match existing naming (`createSectionSchema`, `CreateSectionValues`).

### 2. Define `Schema` and `flow`

```tsx
import { useCallback, useState } from "react"
import {
  Formity,
  type Flow,
  type OnReturn,
  type ReturnOutput,
  type s,
} from "@formity/react"

type Schema = {
  render: React.ReactNode
  struct: [
    s.Form<{ siteName: string }>,
    s.Form<{ cellCount: number }>,
    s.Return<{ siteName: string; cellCount: number }>,
  ]
  inputs: Record<never, never>
  params: Record<never, never>
}

const flow: Flow<Schema> = [
  { form: { fields: () => ({ siteName: ["", []] }), render: StepSiteName } },
  { form: { fields: () => ({ cellCount: [0, []] }), render: StepCellCount } },
  {
    return: ({ siteName, cellCount }) => ({ siteName, cellCount }),
  },
]
```

### 3. Step UI with `@repo/ui`

Each `render` receives `{ fields, back, next }` (and optionally `params`). Use `defaultValues: fields`, `zodResolver(stepSchema)` from core, and `Field` / `Input` / `Select` like the login form.

Call `next(parsedValues)` only after `handleSubmit` succeeds. Call `back()` from a secondary button when provided.

### 4. Mount and complete

```tsx
export function SiteSetupFlow({
  onComplete,
}: {
  onComplete: (output: ReturnOutput<Schema>) => void
}) {
  const onReturn = useCallback<OnReturn<Schema>>(
    (output) => {
      onComplete(output)
    },
    [onComplete]
  )

  return <Formity<Schema> flow={flow} onReturn={onReturn} />
}
```

Wire `onComplete` to a headless mutation (`@repo/domain-*/api (React Query) and @repo/shared/http`) or local `useMutation`. On success: invalidate queries, `toast.success`, navigate away.

## Branching and modules

- **`s.Condition`:** `if: (values) => boolean`, `then: [...]`, `else: [...]` — see Formity tutorial.
- **Large flows:** Extract `Module` files (Job Application pattern) under the feature folder; import into the main `flow` array.
- **Dynamic steps:** AI Form Builder pattern — prefer `s.Loop`; keep each generated step’s Zod in the relevant domain package (even if fields vary by config).

## Formity demo → ConMon mapping

Live demos on [formity.app](https://formity.app) (`forms.formity.app/*`):

| Demo                 | Product analogy                          | Takeaway                              |
| -------------------- | ---------------------------------------- | ------------------------------------- |
| Onboarding Flow      | Manager first-run after invite           | Short linear steps + one branch       |
| Setup Flow           | Mining site / hierarchy setup            | Many forms, optional loading `params` |
| Job Application Flow | Long inspection or assignment intake     | Split into modules                    |
| Checkout Flow        | Export / confirm destructive bulk action | Review step, then `s.Return`          |
| AI Form Builder Flow | Configurable inspection templates        | Loops / dynamic steps                 |

Copy **flow structure**, not Formity’s tutorial `Form` component.

## Container and UX

- Prefer a **dedicated route** for wizards (see `vite-client-ui.mdc`).
- Title Case for step titles and primary buttons; sentence case for hints (`ui-copy-capitalization.mdc`).
- Do not use guided tours inside an active wizard step without pausing the tour (`18-web-guided-tours.mdc`).

## Testing

- Unit-test step Zod schemas in `@repo/domain-*` + `@repo/shared`.
- Component-test individual step components with Testing Library + `userEvent`.
- E2E: one happy path per critical wizard when product adds the flow.

## Agent docs

Context7: `/websites/formity_app` for up-to-date API examples.

## Related

- [11-loading-and-feedback-states.md](./11-loading-and-feedback-states.md) — pending buttons, skeletons
- [18-web-guided-tours.md](./18-web-guided-tours.md) — Joyride vs multi-step forms
