# Screen inventory

Canonical status for UI surfaces. Link flows in [project-user-flows.md](../project-user-flows.md); this file holds paths and shipment status.

| Flow ID | App | Plan phase | Prototype / contract path | Status | Storybook story |
|---------|-----|------------|---------------------------|--------|-----------------|
| marketing-landing | marketing | — | `prototype/web/screens/conmon-landing.html` · `apps/marketing` | selected | — |
| auth-login | web | 1 | `apps/web` login route | selected | — |
| shell-dashboard | web | 1 | `apps/web` app shell | selected | — |
| hierarchy-sites | web | 2 | `apps/web` mining sites | selected | — |
| inspection-capture | web | 3 | `apps/web` artisan inspection | selected | — |
| analytics-reports | web | 4 | `apps/web` manager reports | selected | — |
| mobile-shell | mobile | 7 | `stitch/mobile/DESIGN.md` | candidate | — |
| mobile-inspection | mobile | 7 | `stitch/mobile/DESIGN.md` | candidate | — |

**Status values:** `candidate` | `selected` | `archived` | `spike`

**Soft gate:** Before new UI for a named screen, prefer `selected` or `spike` here (see [product-design-pipeline.mdc](../../../.cursor/rules/product-design-pipeline.mdc)).
