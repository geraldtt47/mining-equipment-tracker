# 02 — Template Repository & Sync

## Strategy (locked decision Q4)

- **RozeBud** dogfoods the template in production
- **Public template** = sanitized periodic export (`release/template-vX.Y`)
- **Child repos** created via GitHub "Use this template" — they do **not** auto-update

## Your existing GitHub template pattern

| Repo | Role | `is_template` |
|------|------|---------------|
| [nextjs-myproject-template](https://github.com/YOUR_GITHUB_ORG/nextjs-myproject-template) | Template | `true` |
| [nextjs-myproject2-template-based-on-myproject-template](https://github.com/YOUR_GITHUB_ORG/nextjs-myproject2-template-based-on-myproject-template) | Child | `false` (has `template_repository` link) |

### How you created it

1. Create repository on GitHub
2. **Settings → General → Template repository** → enable
3. New repo → **Use this template** → creates independent copy with link to parent

### What GitHub does NOT do

- No automatic merge of template fixes into children
- No webhook sync on template push

## Future DDA template repo

Recommended name: `dda-startup-template` (public showcase) or private until ready.

```text
YOUR_GITHUB_ORG/dda-startup-template     ← canonical public template
YOUR_GITHUB_ORG/your-product-a           ← product fork (private or public)
YOUR_GITHUB_ORG/your-product-b           ← another product fork
```

## Publishing RozeBud → template (release process)

```bash
# 1. Create release branch from main
git checkout -b release/template-v1.0

# 2. Sanitize (script: release/template-sanitize.ts)
#    - Remove secrets, .env files
#    - Replace example-core only (no RozeBud-specific product tables in demo)
#    - Scrub PII from seeds
#    - Update README for template audience

# 3. Publish docs from product-architecture
cd C:\MonorepoProjects\product-architecture
bun run scripts/publish-to-template.ts --target /path/to/release-branch

# 4. Push and tag
git push origin release/template-v1.0
git tag template-v1.0
```

## Syncing template fixes INTO a child product

```bash
cd my-product-repo

# One-time: add template as remote
git remote add template https://github.com/YOUR_GITHUB_ORG/dda-startup-template.git
git fetch template

# Option A: merge template main (may have conflicts)
git merge template/main --no-edit

# Option B: cherry-pick template-kit only
git checkout template/main -- template-kit/
bun run template:install -- --target . --name "My Product"

# Option C: sync docs only
bun run /path/to/product-architecture/scripts/publish-to-template.ts --target .
```

## product-architecture → template monorepo

Author docs in `C:\MonorepoProjects\product-architecture`. On release:

```bash
bun run scripts/publish-to-template.ts --target ../rozebud-ai-coaching-agent-platform
```

| Source | Destination in template |
|--------|-------------------------|
| `blueprints/*` | `docs/architecture/` |
| `manual/*` | `docs/manual/` |
| `templates/*` | `template-kit/templates/` |
| `stitch/STITCH-TIPS.md` | `template-kit/cursor/rules/stitch-workflow.mdc` |

## template-kit install (existing)

For forks that are **not** from GitHub template:

```bash
bun run template:install -- \
  --target ../trampit-monorepo \
  --name "Trampit" \
  --slug trampit \
  --preset trampit.sa \
  --topology split \
  --database convex \
  --copy-blueprint
```

See RozeBud `docs/template-kit.md`.

## Employer showcase

Public repos should include:

- `README.md` with architecture diagram link
- `docs/manual/00-getting-started.md` (from publish)
- Sanitized `.env.example` only
- `example-core` demo — not production customer data
- Link to CAPABILITIES.md showing tiered design decisions

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Child repo diverged too far | Cherry-pick `template-kit/` only |
| Merge conflicts on sync | Resolve in platform packages first, then apps |
| Secret leaked in template | Rotate keys; run sanitize script before next release |
