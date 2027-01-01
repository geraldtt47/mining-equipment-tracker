# Decisions — analytics

| Date | Decision | Rationale | Alternatives considered |
|------|----------|-----------|-------------------------|
| 2026-08-20 | Client-side join: PowerSync submitted inspections + REST hierarchy | Managers stay offline-capable; hierarchy is already REST | Dedicated analytics REST endpoint |
| 2026-08-20 | jsPDF + jspdf-autotable for PDF | Downloadable file without print dialog; works offline | Browser `window.print()` stylesheet |
| 2026-08-20 | Email recipients = org ADMIN + MANAGER | No custom recipient list in MVP | Per-site email list |
| 2026-08-20 | Heat map color = min damaging score (1–4) on latest SUBMITTED inspection | Matches condition legend; 5/6 must not hide damage | Average score |
| 2026-08-20 | Full `process-inspection-image` worker | Damage review needs thumbnails in MinIO | Use full-size presigned GET only |
