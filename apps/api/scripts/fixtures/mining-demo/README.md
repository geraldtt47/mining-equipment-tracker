# Mining demo fixtures

JSON-driven seed data for the four-site mining demo. Validated at seed time via Zod in [`../../lib/mining-demo-schema.ts`](../../lib/mining-demo-schema.ts).

## Files

| File | Purpose |
|------|---------|
| `personnel.json` | Admin, managers, artisans (emails, roles, avatar filenames) |
| `sites.json` | Four mining sites, sections, cells, manager/artisan assignments |
| `inspection-scores.json` | Optional per-site/cell score overrides (empty `{}` uses reference CSV) |
| `image-manifest.json` | Component → before/after placeholder image filenames |
| `audit-log.json` | Scripted audit log entries |
| `floatation-cells-heat-map.csv` | Reference cell/component scores (Docker seed copy of docs CSV) |

## Inspection scores

Scores resolve in order:

1. `inspection-scores.json` entry for `siteSlug` + `cellNumber`
2. `floatation-cells-heat-map.csv` in this folder (copy of [docs spec](../../../../docs/product/reference-files/Floatation%20Cells%20Heat%20Map.csv))
3. Deterministic fallback (biased toward scores 3–4)

## Production image mapping

After uploading demo images to MinIO, update `image-manifest.json` with storage keys or keep filenames and let the seed script upload from `placeholder-images/components/{slug}/`.

Passwords stay in JSON for local demo only. Override admin via `SEED_ADMIN_*` env vars (see [`../../lib/seed-config.ts`](../../lib/seed-config.ts)).

## Commands

```bash
bun run seed:mining-demo        # Full demo with photos
bun run seed:mining-demo:full   # + sync passwords + vectorize
bun run seed:mining-demo:clean  # Remove demo sites and users
```
