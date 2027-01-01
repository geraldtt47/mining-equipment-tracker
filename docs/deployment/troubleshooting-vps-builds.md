# VPS build and deploy troubleshooting

Runbook for Dokploy / Docker builds on small VPS hosts (e.g. your VPS provider **CX33**: 4 vCPU, 8 GB RAM, often **no swap**). Copy-paste friendly for other Node monorepos.

## Out-of-memory (OOM) during `docker compose build`

### What it is

The Linux kernel kills processes when RAM is exhausted. On a shared Dokploy host, a heavy `api:build` (`tsc`, bundlers) can consume all memory. The VPS may become unreachable; Dokploy often shows **Cancelled** (not a compile error).

### Symptoms

- Dokploy deploy status: **Cancelled** (log stops mid-build, e.g. at `api:build` / `tsc`)
- SSH / Dokploy UI timeout; whole VPS unresponsive until reboot or memory frees
- `dmesg` shows `Out of memory` / `Killed process`

### Diagnose on the VPS

```bash
free -h
df -h
dmesg | tail -50 | grep -i oom
docker stats --no-stream
```

### Fixes (apply in order)

1. **Cap Node heap and serialize Turbo during image build** — in `docker/Dockerfile.app`:
   ```dockerfile
   ENV NODE_OPTIONS=--max-old-space-size=1024
   RUN bunx turbo run build --filter=web --filter=api --concurrency=1
   ```
   - **512MB** is usually too low for this monorepo (`web` Vite + PWA, `api` tsc).
   - **1536MB + parallel turbo** can still OOM a shared 8 GB host (two heavy processes at once).
   - If the build fails with `JavaScript heap out of memory`, bump heap to **1280** while keeping `--concurrency=1` (do not revert to parallel turbo).
2. **One deploy at a time** — stop other Dokploy stacks before building ConMon.
3. **Add swap** (emergency buffer; slower but prevents hard kills):
   ```bash
   sudo fallocate -l 4G /swapfile && sudo chmod 600 /swapfile
   sudo mkswap /swapfile && sudo swapon /swapfile
   ```
4. **Build off-host** — CI builds/pushes images; VPS only pulls (advanced).
5. **Resize VPS** if builds stay tight after the above.

### Cancelled vs failed vs runtime

| Symptom | Likely cause |
|---------|----------------|
| **Cancelled** mid-`build`, host offline | OOM / resource exhaustion |
| **Failed** with compiler/lint errors | Real code or config issue — fix in repo |
| App up but **500** / MinIO / Postgres errors | Runtime env, migrations, or service down — not build OOM |

## Runtime checks after deploy

```bash
docker compose -f compose/docker-compose.yml ps
docker compose -f compose/docker-compose.yml logs app --tail 100
```

Ensure `OPENAI_API_KEY`, `DATABASE_URL`, and MinIO credentials are set in Dokploy env and whitelisted in compose.

## Optional monitoring

- Prometheus: `node_memory_MemAvailable_bytes`, container memory
- Alert on OOM kills: `node_vmstat_oom_kill` or kernel log shipping
- Grafana dashboard for host + `docker stats`

## Related docs

- [Dokploy production setup](./dokploy-production-setup.md)
- [On-call runbook](./on-call-runbook.md)
- [Mining demo seed](../product/mining-demo-seed.md) — production `seed:mining-demo:revectorize`
