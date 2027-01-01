# 07 — Development quality gate

## Definition

**Quality gate** = automated checks that block commits and CI when code violates DDA boundaries or lint rules. Husky runs lint-staged on staged files; Oxlint + Oxfmt give fast pre-commit feedback; ESLint + Prettier run in CI via Turbo (`lint:eslint`, `format:check`).

## Simple analogy

Airport security before boarding: fix carry-on issues at the gate, not after takeoff.

## Template default

| Step          | Tool                                | What it enforces                                                                                |
| ------------- | ----------------------------------- | ----------------------------------------------------------------------------------------------- |
| Pre-commit    | Husky → lint-staged                 | `oxlint --deny-warnings` + `oxfmt` on staged sources (DDA imports mirrored in `.oxlintrc.json`) |
| CI (fast)     | `bun run lint:fast`                 | Whole-repo Oxlint                                                                               |
| CI (deep)     | `turbo lint:eslint format:check`    | ESLint (`--max-warnings=0`), Prettier check, cached per package                                 |
| Local / CI    | `bun run lint`, `bun run typecheck` | Deep lint + types                                                                               |
| AI doc parity | `bun run sync:ai-docs`              | `AGENTS.md` ↔ Copilot instructions                                                              |

Full rule reference: [.cursor/rules/eslint-precommit.mdc](../.cursor/rules/eslint-precommit.mdc).

## DDA boundaries (Oxlint + ESLint)

Apps (`apps/*`) must **not** import:

- `@repo/database` / `@repo/prisma` / `@prisma/client` (legacy RozeBud except during migration)
- `convex/react`, `convex/_generated`

Template installs use `@repo/<product>/headless` or `@repo/database/headless` for data.

### ConMon — `eslint-plugin-boundaries`

Configured in [eslint.config.mjs](../../eslint.config.mjs):

| From       | May import                                       |
| ---------- | ------------------------------------------------ |
| `app`      | `app`, `feature`, `domain`, `shared`, `platform` |
| `feature`  | `domain`, `shared`, `platform`                   |
| `domain`   | `shared`, `domain`                               |
| `platform` | `platform`, `shared`                             |
| `shared`   | `shared`                                         |

**Client apps** (`apps/web`, `apps/mobile`, `apps/marketing`) must not import `@repo/database` or `@prisma/client` ([eslint.shared.mjs](../../eslint.shared.mjs)). Data flows through **`@repo/domain-*/api`** and **`@repo/shared/http`**.

**`apps/api`** is the persistence adapter: may use `@repo/database`, `@repo/auth`, domain `./schemas` and `./services`.

Full governance summary: [ARCHITECTURE.md](../../ARCHITECTURE.md) §5.

## Catch clause / unused vars

- Prefer `catch { }` when binding unused
- Prefix intentionally unused params with `_`

## Optional reference (RozeBud)

RozeBud historically allowed direct DB in a Next monolith — see [14-rozebud-divergences.md](./14-rozebud-divergences.md). **ConMon `apps/web` does not import `@repo/database`.**

## Checklist

- [ ] Do not use `git commit --no-verify` except documented emergencies
- [ ] Fix warnings — they fail the gate same as errors
- [ ] After editing `AGENTS.md`, run `bun run sync:ai-docs`
- [ ] Scaffold forks copy Husky + lint-staged from template-kit / root

## Related

- [13-scaffold-template-kit.md](./13-scaffold-template-kit.md)
- [01-mental-model.md](./01-mental-model.md)
