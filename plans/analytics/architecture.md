# Architecture — analytics

```mermaid
flowchart LR
  subgraph client [apps/web]
    Hierarchy[REST hierarchy]
    PS[PowerSync inspections]
    Core["@repo/domain-hierarchy/services analytics helpers"]
    UI[dashboard reports damage review]
    Hierarchy --> Core
    PS --> Core
    Core --> UI
  end
  subgraph api [apps/api]
    Upload[PowerSync upload]
    Boss[pg-boss]
    Alert[send-manager-alert]
    Thumb[process-inspection-image]
    Upload --> Boss
    Boss --> Alert
    Boss --> Thumb
  end
```

- Pure aggregations live in `@repo/domain-*` + `@repo/shared`.
- `SiteNotificationSetting` is REST-only (not synced).
- Photos are viewed via `POST /api/media/view` presigned GET.
