# Mining demo seed runbook

Full demo data for stakeholder walkthroughs: four platinum sites, realistic inspection scores, damage photos, and manager site access.

## Prerequisites

1. Local infra running: `bun run docker:infra:up` (Postgres `:5434`, MinIO, PowerSync)
2. Migrations applied: `cd packages/database && bunx prisma migrate dev`
3. Optional for AI: `OPENAI_API_KEY` in root `.env`

## Seed commands

| Command                                | Purpose                                                                                                        |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `bun run seed:mining-demo`             | Personnel, 4 sites, inspections, photos, audit logs, AI knowledge chunks (idempotent upsert)                   |
| `bun run seed:mining-demo:full`        | Above + `--sync-passwords` + `--vectorize` (see [when to use `:full`](#when-to-use-full-vs-seed--revectorize)) |
| `bun run seed:mining-demo:clean`       | **Destructive** — remove demo sites/users and `seed/` MinIO objects (keeps admin)                              |
| `bun run seed:mining-demo:revectorize` | Clear org embeddings, then re-batch vectorize (no data re-seed)                                                |

Photos are included by default. Pass `--no-photos` to skip MinIO component uploads.

**Full production decision guide:** [Production rollout guide](#production-rollout-guide) below.

## Demo logins

All passwords: **`password123`**

| Role    | Email                                    | Sites                 |
| ------- | ---------------------------------------- | --------------------- |
| Admin   | admin@admin.com                          | All                   |
| Manager | thabo.mokoena@mining-demo.example.com   | Valterra, Impala      |
| Manager | lerato.nkosi@mining-demo.example.com    | Sibanye-Stillwater    |
| Manager | sizwe.dlamini@mining-demo.example.com   | Northam Platinum      |
| Artisan | bongani.khumalo@mining-demo.example.com | Valterra A, Northam A |

See [`apps/api/scripts/fixtures/mining-demo/personnel.json`](../../apps/api/scripts/fixtures/mining-demo/personnel.json) for the full roster.

## Fixture layout

JSON fixtures live in [`apps/api/scripts/fixtures/mining-demo/`](../../apps/api/scripts/fixtures/mining-demo/). Validated by Zod at seed time.

- **Inspection scores** resolve from `inspection-scores.json` → reference CSV → deterministic fallback
- **Damage photos** use `image-manifest.json` mapping to `placeholder-images/components/{slug}/`
- **Before** image → `storageKey`; **after** image → `thumbnailKey` on damage review

## Demo walkthrough

1. `bun run seed:mining-demo:full`
2. Start app: `bun dev`
3. Login as **thabo.mokoena@mining-demo.example.com**
4. Open **Site Dashboard** → Valterra heat map shows color-coded cells
5. **Sites** → cell cards show manager, artisan, last inspection, critical counts
6. **Reports** → color-coded table; export PDF with filled score cells
7. **Damage Review** → before/after pairs for score 1–2 components
8. **AI Analysis** (after vectorization): _"Which cells have severely damaged dispersers?"_

## AI vectorization

- Admin **Settings → AI**: activate or run `seed:mining-demo:full --vectorize`
- Requires API running with pg-boss workers and `OPENAI_API_KEY`
- Status progresses `QUEUED` → `PROCESSING` → `COMPLETED`
- Manager AI page queries vectorized submitted inspections and org knowledge chunks via RAG + SQL aggregates

### Example AI prompts (after vectorization)

Use existing demo cell numbers (e.g. **440FT01-1** on Valterra / Impala):

- _Which personnel runs Impala Platinum?_
- _Who inspects cell 440FT01-1?_
- _When was the last inspection submitted at Impala Platinum?_
- _Which cells have severely damaged dispersers?_ (existing damage / RAG)

### Refresh embeddings after deploy

When embedding text or knowledge chunks change:

```bash
bun run seed:mining-demo:revectorize
```

Requires `OPENAI_API_KEY` in the app container. Clears org inspection + knowledge embeddings, then re-runs batch vectorization.

### RAG evaluation (local)

After vectorization, score Manager AI Analysis against the golden dataset:

```bash
bun run rag:eval
bun run rag:eval:report
```

See [RAG evaluation](../testing/rag-evaluation.md).

## Avatars and cell hero images

Demo seed stores **MinIO storage keys** in `user.image` and `cell.imageUrl` (not public URLs). The web app presigns via `POST /api/media/view`.

**Production users seeded before this change** may still have full MinIO URLs in the database. Re-run personnel + sites seed to rewrite keys:

```bash
bun run seed:mining-demo
```

Or run `seed:mining-demo:full` on a clean org if acceptable.

## Production rollout guide

Use this section when deploying code that changes demo seed data, avatars, or AI embeddings (agents: follow this before recommending seed commands on VPS).

All commands run from the **app container** working directory `/app` unless noted. Requires `OPENAI_API_KEY` in Dokploy **and** whitelisted in [`compose/docker-compose.yml`](../../compose/docker-compose.yml) for any vectorize step — redeploy after compose env changes.

Verify the key before vectorization:

```bash
printenv OPENAI_API_KEY | wc -c
# Should be > 1 (non-empty)
```

### Apply migrations first

When the deploy includes new Prisma migrations (e.g. `AiKnowledgeChunk`):

```bash
cd /app/packages/database
bunx prisma migrate deploy
cd /app
```

The container entrypoint usually runs `migrate deploy` on start; run manually if `/api/health` is OK but a new table is missing.

### Do you need `seed:mining-demo:clean` first?

**Usually no** on an existing production demo.

| `clean` does                                        | When to use                          |
| --------------------------------------------------- | ------------------------------------ |
| Deletes all four demo sites (and their inspections) | You want a **full wipe** and rebuild |
| Removes demo users (keeps `admin@admin.com`)        | Corrupted or inconsistent demo data  |
| Deletes MinIO objects under `seed/` prefix          | Starting demo from scratch           |

**Do not run `clean`** for routine updates (avatar key fix, new AI knowledge chunks, embedding text changes). `seed:mining-demo` is **idempotent** — it upserts users, sites, inspections, and knowledge chunks without wiping the org.

### When to use `:full` vs `seed` + `revectorize`

| Command                        | What it includes                                | Passwords                      | Embeddings                                                                      |
| ------------------------------ | ----------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------- |
| `seed:mining-demo`             | Re-seed/upsert all demo data + knowledge chunks | Unchanged                      | Only rows with `embedding IS NULL` if you pass `--vectorize` manually           |
| `seed:mining-demo:full`        | Same + `--sync-passwords` + `--vectorize`       | Reset to fixture `password123` | Only **NULL** embeddings (skips already-vectorized inspections)                 |
| `seed:mining-demo:revectorize` | **No** data re-seed                             | Unchanged                      | Clears **all** org inspection + knowledge embeddings, then re-embeds everything |

**Recommended paths:**

| Situation                                                                            | Commands                                                                                                    |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| **First-time prod demo** (empty or fresh org)                                        | `bun run seed:mining-demo:full` — or `seed:mining-demo` then `revectorize` if you must avoid password reset |
| **Routine deploy** (demo already seeded; code changed avatars / AI / embedding text) | `bun run seed:mining-demo` → `bun run seed:mining-demo:revectorize`                                         |
| **Only embedding text changed** (DB content unchanged)                               | `bun run seed:mining-demo:revectorize` only                                                                 |
| **Start completely over**                                                            | `bun run seed:mining-demo:clean` → `seed:mining-demo` + `revectorize` (or `:full` if password reset is OK)  |

**Why not only `:full` after an update?**

1. `--sync-passwords` resets every demo user to `password123` — avoid on prod if passwords were customized.
2. `--vectorize` only embeds rows where `embedding` is **NULL**. Existing inspection vectors are **not** refreshed. After embedding text changes, you still need **`revectorize`** to rebuild inspection vectors.

### What `revectorize` does

Script: [`apps/api/scripts/seed-mining-demo-revectorize.ts`](../../apps/api/scripts/seed-mining-demo-revectorize.ts)

1. **`clearOrganizationEmbeddings`** — sets `embedding = NULL` on:
   - all **submitted inspections** in the org (via site → section → cell join)
   - all **`AiKnowledgeChunk`** rows for the org
2. **`batchVectorizeOrg`** — calls OpenAI to embed, in order:
   - submitted inspections with NULL embeddings (enriched text: manager, slug, inspector email, status, components)
   - knowledge chunks with NULL embeddings (site rosters + cell assignments)

It does **not** create users, sites, inspections, or upload photos. Expect several minutes and OpenAI API usage (hundreds of inspection rows + ~60 knowledge chunks). Watch **Admin → Settings → AI** for `PROCESSING` → `COMPLETED`.

### Post-deploy checklist (existing production)

After deploying avatar presign + AI knowledge changes:

```bash
cd /app
bun run seed:mining-demo
bun run seed:mining-demo:revectorize
```

Then verify:

- Manager/artisan avatars and cell hero images on site detail (presigned via `/api/media/view`)
- AI prompts: _Which personnel runs Impala Platinum?_, _Who inspects cell 440FT01-1?_, _When was the last inspection submitted at Impala Platinum?_

## Analytics without PowerSync

If PowerSync is offline, the web app falls back to `GET /api/sites/:siteId/analytics` so managers still see seeded inspection data immediately after seeding.

## Production notes

- Docker `app` image includes `apps/api/src` and `placeholder-images/` so `bun run seed:mining-demo*` works from `/app`; the running API still uses `dist/`.
- Keep passwords out of production JSON; use env overrides (`SEED_ADMIN_*`)
- Upload real component photos to MinIO and update `image-manifest.json` with storage keys
- Manager visibility requires `UserSiteAssignment` at site scope (seeded from `managerEmail` in `sites.json`)
