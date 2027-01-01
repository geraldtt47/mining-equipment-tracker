# {{PROJECT_NAME}} — user flows (happy paths)

Document **primary success paths** per surface. Use mermaid for sequences; keep copy aligned with [project-scope.md](./project-scope.md).

---

## Web (dashboard / product shell)

### Flow: Sign in → home

```mermaid
sequenceDiagram
  participant User
  participant Web as apps/dashboard
  participant Auth as Better Auth
  participant API as apps/api or convex

  User->>Web: Open /login
  User->>Web: Submit credentials
  Web->>Auth: Sign in
  Auth->>API: Session / token
  API-->>Web: Authenticated session
  Web-->>User: Redirect /dashboard
```

### Flow: Core job-to-be-done

```mermaid
flowchart LR
  A[Dashboard] --> B[Primary action]
  B --> C[Confirmation / detail view]
```

_Replace nodes with your product steps._

---

## Mobile (Expo)

### Flow: Cold start → authenticated home

```mermaid
sequenceDiagram
  participant User
  participant App as apps/mobile
  participant API as API or Convex

  User->>App: Launch app
  App->>API: Restore session / login
  API-->>App: User context
  App-->>User: Tab home screen
```

### Flow: Primary mobile action

_Describe one happy path; link Maestro `testID`s from `stitch/mobile/DESIGN.md` when defined._

---

## Desktop (Tauri)

Desktop reuses **web** UI and **`web` i18n** messages. Happy paths should mirror web unless you document a delta (e.g. offline, native menu).

```mermaid
flowchart TB
  Tauri[Tauri shell] --> WebView[Embedded web / dashboard]
  WebView --> API[Same API as web]
```

---

## Marketing / public (if `apps/marketing`)

```mermaid
flowchart LR
  Visitor[Landing] --> Blog[Blog / content]
  Visitor --> Auth[Sign up]
  Auth --> Product[Product app]
```

---

## Admin / operator (optional)

_Short sequence for support, seed, or config — link to `docs/deployment/` runbooks._

---

## Related

- [project-scope.md](./project-scope.md)
- [stitch/mobile/DESIGN.md](../../stitch/mobile/DESIGN.md) — mobile IA + testIDs
- [docs/manual/10-cross-platform-design.md](../../docs/manual/10-cross-platform-design.md)
