# Sablier on Dokploy (Asset ConMon)

Scale **`app` to zero** after **15 minutes** idle. **Postgres and PowerSync stay running.** If you add a separate Traefik-routed **`api`** service (Contralysis-style split stack), label **`api` as well** with the same `sablier.group` as `app`.

| Overlay | Router | `sablier.group` |
|---------|--------|-----------------|
| `compose/docker-compose.prod.yml` | `your-app-production` | `asset-conmon-production` |
| `compose/docker-compose.development.yml` | `your-app-development` | `asset-conmon-development` |

Sablier labels and idle timeouts are documented in this guide and in `compose/docker-compose.prod.yml` / `compose/docker-compose.development.yml`. For Cursor-assisted deploy work, add a **global** rule in your editor (for example Dokploy + Sablier compose labels) so agents do not drop `traefik` / `sablier` labels on redeploy.

Redeploy the Dokploy Compose app after merging label changes.
