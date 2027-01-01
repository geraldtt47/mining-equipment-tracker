# React Bits (via shadcn registry)

ConMon installs [React Bits](https://reactbits.dev) animation primitives into `@repo/ui` using the shadcn CLI and the `@react-bits` registry.

## Registry

Configured in [`packages/ui/components.json`](../../packages/ui/components.json):

```json
"registries": {
  "@react-bits": "https://reactbits.dev/r/{name}.json"
}
```

## Add components

From `packages/ui`:

```bash
bunx shadcn@latest add @react-bits/FadeContent-TS-TW --yes
```

In Cursor, use the **shadcn MCP**: `search_items_in_registries` with `registries: ["@react-bits"]`, then `get_add_command_for_items`.

## Installed primitives

| Component | Path | Deps |
|-----------|------|------|
| FadeContent | `@repo/ui/components/FadeContent` | `gsap` |
| BlurText | `@repo/ui/components/BlurText` | `motion` |

## ConMon wrappers

Prefer these over raw props in apps:

| Wrapper | Import | Use |
|---------|--------|-----|
| Landing section reveal | `@repo/ui/components/motion/landing-section-fade` | Marketing scroll sections |
| Landing mount | `@repo/ui/components/motion/landing-mount-fade` | Hero / above-the-fold |
| Auth card | `@repo/ui/components/motion/auth-mount-fade` | `AuthPageShell` |

Wrappers honor `prefers-reduced-motion` via the underlying React Bits components.
