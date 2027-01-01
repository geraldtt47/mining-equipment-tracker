> **Reference only — do not edit for your product.** Vendored from the **Helpdesk** app — “Helpdesk” here is correct for this sample only; your product must set its own **display name** in `stitch/mobile/DESIGN.md` → **Product identity**. Copy structure, replace `@helpdesk/*`, routes, inventory, and all product naming. See [DESIGN-FORMAT.md](../DESIGN-FORMAT.md#product-naming).

# Mobile DESIGN.md — Helpdesk

> **Canonical mobile Stitch input** — import this entire file into Stitch (390px). Spec-shaped YAML + appendix below.

<!-- STITCH_SPEC_SYNC:START -->
---
version: alpha
name: Helpdesk Mobile (lyra)
description: Agent/admin helpdesk mobile app — Lyra layout, Outfit, semantic tokens from @helpdesk/theme
colors:
  background: "#ffffff"
  foreground: "#0c0c09"
  card: "#ffffff"
  card-foreground: "#0c0c09"
  popover: "#ffffff"
  popover-foreground: "#0c0c09"
  primary: "#1447e6"
  primary-foreground: "#eff6ff"
  secondary: "#f4f4f5"
  secondary-foreground: "#18181b"
  muted: "#f4f4f0"
  muted-foreground: "#7c7c67"
  accent: "#f4f4f0"
  accent-foreground: "#1d1d16"
  destructive: "#e7000b"
  border: "#e8e8e3"
  input: "#e8e8e3"
  ring: "#abab9c"
  chart-1: "#8ec5ff"
  chart-2: "#2b7fff"
  chart-3: "#155dfc"
  chart-4: "#1447e6"
  chart-5: "#193cb8"
  sidebar: "#fbfbf9"
  sidebar-foreground: "#0c0c09"
  sidebar-primary: "#155dfc"
  sidebar-primary-foreground: "#eff6ff"
  sidebar-accent: "#f4f4f0"
  sidebar-accent-foreground: "#1d1d16"
  sidebar-border: "#e8e8e3"
  sidebar-ring: "#abab9c"
typography:
  headline-lg:
    fontFamily: Outfit Variable
    fontSize: 28px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Outfit Variable
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.25
  body-md:
    fontFamily: Outfit Variable
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: Outfit Variable
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.45
  label-md:
    fontFamily: Outfit Variable
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.4
  caption:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.35
    letterSpacing: 0.02em
rounded:
  none: 0px
  sm: 0px
  md: 0px
  lg: 0px
  xl: 0px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: 12px
  button-primary-pressed:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.md}"
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.secondary-foreground}"
    rounded: "{rounded.md}"
    padding: 12px
  input-default:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: 8px
  card-default:
    backgroundColor: "{colors.card}"
    textColor: "{colors.card-foreground}"
    rounded: "{rounded.md}"
    padding: 16px
---
# Design System: Helpdesk Mobile

_Machine-readable tokens in YAML front matter above. Last sync: 2026-07-28T14:43:24.581Z (bun run theme:build). Preset: **lyra**._

## Overview

Helpdesk **mobile** for **agents and admins**: tickets, dashboard metrics, users (admin), profile. Visual language is **Lyra** (sharp corners), **Outfit** sans, **blue primary** from @helpdesk/theme. Density is practical for field use — clear hierarchy, minimal decoration. Stitch canvas: **390px** width. Implementation: Expo Router, Uniwind, @helpdesk/ui-mobile.

## Colors

Semantic tokens (light mode prose). YAML lists full light palette; dark reference table below.

- **primary (#1447e6):** CTAs, links, active tab
- **primary-foreground (#eff6ff):** Text on primary
- **background (#ffffff):** Screen base
- **foreground (#0c0c09):** Primary text
- **secondary (#f4f4f5):** Secondary buttons, chips
- **muted-foreground (#7c7c67):** Secondary text, placeholders
- **destructive (#e7000b):** Errors, delete actions
- **border (#e8e8e3):** Dividers, input borders
- **card (#ffffff):** Elevated surfaces

### Light mode reference

| Token | Hex | Typical use |
|-------|-----|-------------|
| background | #ffffff | Screen base |
| foreground | #0c0c09 | Primary text |
| card | #ffffff | Elevated surfaces |
| card-foreground | #0c0c09 | Text on card |
| popover | #ffffff | Sheets, popovers |
| popover-foreground | #0c0c09 | Text on popover |
| primary | #1447e6 | CTAs, links, active tab |
| primary-foreground | #eff6ff | Text on primary |
| secondary | #f4f4f5 | Secondary buttons, chips |
| secondary-foreground | #18181b | Text on secondary |
| muted | #f4f4f0 | Skeletons, subtle fills |
| muted-foreground | #7c7c67 | Secondary text, placeholders |
| accent | #f4f4f0 | Hover / highlight surfaces |
| accent-foreground | #1d1d16 | Text on accent |
| destructive | #e7000b | Errors, delete actions |
| border | #e8e8e3 | Dividers, input borders |
| input | #e8e8e3 | Input backgrounds |
| ring | #abab9c | Focus rings |
| chart-1 | #8ec5ff | Charts (series 1) |
| chart-2 | #2b7fff | Charts (series 2) |
| chart-3 | #155dfc | Charts (series 3) |
| chart-4 | #1447e6 | Charts (series 4) |
| chart-5 | #193cb8 | Charts (series 5) |
| sidebar | #fbfbf9 | Nav chrome background |
| sidebar-foreground | #0c0c09 | Nav text |
| sidebar-primary | #155dfc | Nav active / brand |
| sidebar-primary-foreground | #eff6ff | Text on sidebar primary |
| sidebar-accent | #f4f4f0 | Nav hover surface |
| sidebar-accent-foreground | #1d1d16 | Text on sidebar accent |
| sidebar-border | #e8e8e3 | Nav dividers |
| sidebar-ring | #abab9c | Nav focus ring |

### Dark mode reference

| Token | Hex | Typical use |
|-------|-----|-------------|
| background | #0c0c09 | Screen base |
| foreground | #fbfbf9 | Primary text |
| card | #1d1d16 | Elevated surfaces |
| card-foreground | #fbfbf9 | Text on card |
| popover | #1d1d16 | Sheets, popovers |
| popover-foreground | #fbfbf9 | Text on popover |
| primary | #193cb8 | CTAs, links, active tab |
| primary-foreground | #eff6ff | Text on primary |
| secondary | #27272a | Secondary buttons, chips |
| secondary-foreground | #fafafa | Text on secondary |
| muted | #2b2b22 | Skeletons, subtle fills |
| muted-foreground | #abab9c | Secondary text, placeholders |
| accent | #2b2b22 | Hover / highlight surfaces |
| accent-foreground | #fbfbf9 | Text on accent |
| destructive | #ff6467 | Errors, delete actions |
| border | #ffffff | Dividers, input borders |
| input | #ffffff | Input backgrounds |
| ring | #7c7c67 | Focus rings |
| chart-1 | #8ec5ff | Charts (series 1) |
| chart-2 | #2b7fff | Charts (series 2) |
| chart-3 | #155dfc | Charts (series 3) |
| chart-4 | #1447e6 | Charts (series 4) |
| chart-5 | #193cb8 | Charts (series 5) |
| sidebar | #1d1d16 | Nav chrome background |
| sidebar-foreground | #fbfbf9 | Nav text |
| sidebar-primary | #2b7fff | Nav active / brand |
| sidebar-primary-foreground | #eff6ff | Text on sidebar primary |
| sidebar-accent | #2b2b22 | Nav hover surface |
| sidebar-accent-foreground | #fbfbf9 | Text on sidebar accent |
| sidebar-border | #ffffff | Nav dividers |
| sidebar-ring | #7c7c67 | Nav focus ring |

## Typography

- **Primary sans:** Outfit Variable — headlines, body, labels (see YAML typography scale).
- **Mono:** JetBrains Mono — captions, metrics, timestamps.
- **headline-lg (28px / 600):** Screen titles (e.g. Sign In).
- **body-md (16px / 400):** Default body and inputs.
- **label-md (14px / 500):** Field labels, button labels.
- **caption (12px mono):** Metadata and table helpers.

## Layout

- **Stitch viewport:** 390px phone width.
- **Safe area:** Full-screen layouts respect notches and home indicators.
- **Touch targets:** Minimum 44pt for primary actions.
- **Spacing scale:** 4 / 8 / 16 / 24 / 32px (YAML spacing).
- **Navigation:** Expo Router — auth gate, tab bar (Dashboard, Tickets, Users admin-only, Profile), stack detail tickets/[id], modal settings.

## Elevation & Depth

Flat, product-UI aesthetic: hierarchy via **background / card / border** contrast, not heavy shadows. Use border and muted fills for separation. Reserve strong color for primary CTAs and destructive actions.

## Shapes

Lyra preset: **radius 0rem** on interactive and container elements (YAML rounded scale). Sharp, engineered corners — no large pill radii unless a component explicitly requires rounded.full.

## Components

Target package: @helpdesk/ui-mobile (Uniwind className). YAML components maps atoms:

- **Button primary:** background = primary, text = primary-foreground, padding 12px.
- **Button secondary:** secondary / secondary-foreground.
- **Input:** background + foreground, border token via Uniwind border-border.
- **Card:** card / card-foreground, padding 16px.
- **Badge, Skeleton:** map to secondary and muted tokens.

Stitch exports land in packages/ui-mobile/src/ before app screens import them.

## Do's and Don'ts

- Do use semantic token names and hex from this file — no ad-hoc colors in frames.
- Do design at **390px** for mobile; export to packages/ui-mobile, not directly into apps/mobile/app/.
- Do split Stitch output into primitives vs screen layout; remove web-only markup.
- Don't copy-paste mobile frames into web (1280px) or vice versa.
- Don't put API calls or data fetching in exported presentational components.
- Do add Storybook stories when apps/storybook-native exists.

<!-- STITCH_SPEC_SYNC:END -->

## Stitch operator tips

- Enable Stitch MCP in Cursor: [Stitch MCP setup](https://stitch.withgoogle.com/docs/mcp/setup)
- **Format:** [docs/stitch/DESIGN-FORMAT.md](../../docs/stitch/DESIGN-FORMAT.md) — generated spec block vs manual appendix
- **Parity gate:** Run a grill-me / parity Q&A **before** editing this appendix (see [docs/stitch/DESIGN-FORMAT.md](../../docs/stitch/DESIGN-FORMAT.md#before-you-edit-the-appendix))
- **Viewport:** 390px only — do not reuse 1280px web frames
- **Export target:** `packages/ui-mobile/src/...` — never paste exports directly into `apps/mobile/app/`
- **Procedures:** [docs/manual/08-stitch-workflow.md](../../docs/manual/08-stitch-workflow.md)

### MCP prompt pattern

```text
Using stitch/mobile/DESIGN.md (YAML + appendix: Parity contract, Screen specifications) and the <FrameName> frame from Stitch project <id>,
export React Native components with Uniwind classNames into packages/ui-mobile/src/<feature>/.
Match layout blocks and RBAC in Screen specifications. Include a Storybook story stub. No API calls in presentational exports.
```

## Stitch project

- **Project ID**: _(add when created)_
- **Project URL**: _(optional)_

## Parity contract

- **Canonical UI reference:** implemented web dashboard — routes in `apps/dashboard/src/App.tsx` and pages under `apps/dashboard/src/pages/`.
- **Canonical API reference:** `apps/api` REST routes used by the dashboard (same params and RBAC).
- **Rule:** Every screen in **Screen specifications** must list a **Web reference** (page + key components). If a control exists on web, it belongs in the Stitch frame unless listed under **Mobile-only**.
- **Web parity:** Login, dashboard (metrics + charts), tickets list filters and pagination, ticket detail (thread, update, assign, summarize, polish reply), users CRUD (admin).
- **Mobile-only:** Profile tab shell; dark mode toggle on Profile (web has no theme toggle in `Navbar`). Prefer Profile over a separate Settings modal for Stitch v1.
- **Out of scope:** Customer-facing app, marketing site, inventing features not on web (e.g. generic “insights” widgets, mystery FABs, extra tabs).

## Product context

- **Users:** `agent` and `admin` (Better Auth session; roles from `@helpdesk/shared`).
- **Mobile role:** Supporting client — **feature parity** with `apps/dashboard` where routes overlap; RBAC hides admin-only UI (Users tab, assign agent, admin ticket chips).
- **AI (agent/admin):** Summarize ticket (`POST /api/ai/summarize-ticket`), view/delete summary, AI Polish on reply draft (`POST /api/ai/polish-reply`), buttons disabled when `GET /api/ai/status` returns `enabled: false`.

## Navigation (Expo Router)

- Auth gate: unauthenticated → `(auth)/login`
- Tabs: Dashboard, Tickets, Users (`admin` only — hide tab for agents), Profile
- Stack: `tickets/[id]` (push from tickets list)
- Loading: skeletons on lists/cards/metrics; inline field errors on forms; full-screen load error for list fetch failures (mirror web `LoadError`)

## User flows

Testable journeys for Stitch frames and Maestro extensions:

1. **Agent — core:** Login → Dashboard (metrics + charts load) → Tickets → toggle **Show AI-resolved** → open ticket → **Summarize** (if new messages) → type reply → **AI Polish** → Send Reply.
2. **Admin — operations:** Flow 1 → Users tab → Add user → Edit user → Delete user (confirm). On Tickets: **Open Tickets (n)** shortcut, **Agents Online** sheet, **Show/Hide AI-resolved** (second row when not agent-only layout).
3. **Agent — RBAC:** Users tab not visible; no Assign agent on ticket detail; no admin open-count / online-agents chips on tickets.

## Screen specifications

Each subsection is normative for Stitch @ 390px. Use semantic tokens from the YAML block above.

### `(auth)/login` — `Mobile/Login`

- **Web reference:** `apps/dashboard/src/pages/LoginPage.tsx`
- **Layout blocks (top → bottom):** Helpdesk logo; card with title/description; email field; password field; root API error; primary **Sign in** button.
- **RBAC:** Public; redirect when session exists.
- **APIs:** Better Auth `signIn.email`; `loginSchema` from `@helpdesk/shared`.
- **States:** submitting; field validation errors; invalid credentials (inline root error).
- **Must not include:** Registration, social login, forgot-password (unless added to web first).

### `(tabs)/index` — `Mobile/Dashboard`

- **Web reference:** `apps/dashboard/src/pages/DashboardPage.tsx`, `metrics-cards.tsx`, `tickets-resolve-pie.tsx`, `tickets-total-open-pie.tsx`, `tickets-timeseries.tsx`
- **Layout blocks:**
  1. Welcome headline (`Welcome back, {name}`) + muted subtitle (“Your helpdesk dashboard is ready.”)
  2. **Metric row** (scroll horizontal or 2-column grid): **Total**, **Open**, **AI Resolved**, **% AI**, **Avg Res Time** — each card with label, value, info affordance (tooltip or sheet explaining metric)
  3. Chart card **Resolved: AI vs Human** (pie; `chart-1`…`chart-5` series colors)
  4. Chart card **Total vs Open** (pie)
  5. Chart card **Tickets per day** (bar/time series)
- **RBAC:** Authenticated agent and admin.
- **APIs:** `GET /api/tickets/metrics?range=7d` — `overview`, `pie`, timeseries payload (same as web). Query key: `["dashboard", "overview"]`, `["dashboard", "pie"]`, etc.
- **States:** skeleton per card/chart; zero-data charts still render axes/legend with zeros.
- **Must not include:** Only two stat cards; decorative KPIs not on web; FAB; quick-action buttons not on web.

### `(tabs)/tickets` — `Mobile/TicketsList`

- **Web reference:** `apps/dashboard/src/pages/TicketsPage.tsx`, `TicketFilterBar.tsx`, `TicketsTable.tsx` (row semantics), `TicketsPagination.tsx`
- **Layout blocks:**
  1. Screen title **Tickets**
  2. **Filter bar:** search (“Search by subject or sender…”); status select (All, Open, Resolved, Closed); category select (All, General Question, Technical Question, Refund Request); **Clear** when any filter active
  3. **Admin row:** **Open Tickets ({count})** button (sets status=open, clears search/category); **Agents Online** / **Agents Offline** button → bottom sheet **Online Agents** (list name + email)
  4. **Show AI-resolved** / **Hide AI-resolved** toggle (Bot icon) — visible to agent and admin (admin: second row if needed for space)
  5. **Ticket cards** (not table): tap → `tickets/[id]`; each card shows unread dot (`hasUnreadReply`), subject, `#ticketNumber`, optional **AI** badge (`resolvedByAi`), from name/email, status badge, category badge, assigned name, received date
  6. **Pagination** footer (page size from `TICKETS_PAGE_SIZE`); sort controls (subject, from, status, category, received) — sheet or header actions matching web `sortBy` / `sortOrder`
- **RBAC:** Admin sees open-count and agents UI; agent does not.
- **APIs:** `GET /api/tickets` with `sortBy`, `sortOrder`, `page`, `search`, `status`, `category`, `includeAiResolved=true` when toggled; admin `GET /api/tickets` open count; `GET /api/agents/online` (+ SSE optional in app, not in Stitch static frame).
- **States:** pull-to-refresh; loading skeletons; empty filtered vs empty global copy (mirror `ListEmptyState` messages); load error screen.
- **Must not include:** Client-only search over first page; missing AI-resolved toggle; table with horizontal scroll as primary pattern.

### `tickets/[id]` — `Mobile/TicketDetail`

- **Web reference:** `apps/dashboard/src/pages/TicketDetailPage.tsx`, `ticket-header.tsx`, `ticket-meta.tsx`, `assigned-agent-card.tsx`, `summary-card.tsx`, `summarize-button.tsx`, `reply-form.tsx`, `update-ticket-button.tsx`, `assign-agent-button.tsx`
- **Layout blocks:**
  1. Back to tickets
  2. Subject + status badge; **Update** (sheet: status + category) for agent/admin
  3. Meta: ticket number, from name/email, category, created/updated
  4. Assigned agent label; **Summarize** button; **Assign** (admin only)
  5. **Summary card** when `latestSummary` exists (timestamp, revision, delete with confirm)
  6. **Messages** section with count; customer vs agent message bubbles/cards
  7. **Reply:** textarea; **AI Polish** (outline, wand icon); **Send Reply** — agent/admin only
- **RBAC:** Reply, summarize, polish: agent + admin. Assign + update: agent/admin update ticket; assign agent admin-only.
- **APIs:** `GET /api/tickets/:id`; `POST /api/tickets/:id/messages`; `PATCH` via update ticket flow; `POST /api/ai/summarize-ticket`; `DELETE /api/ai/ticket-summary/:id`; `POST /api/ai/polish-reply`; `GET /api/ai/status`.
- **States:** Summarize disabled when no new messages since last summary (mirror web); polish disabled when draft empty or AI off; sending reply pending.
- **Must not include:** “AI suggest” generic button; chat copilot not on web; floating compose unrelated to reply form.

### `(tabs)/users` — `Mobile/Users`

- **Web reference:** `apps/dashboard/src/pages/UsersPage.tsx`, `UsersTable.tsx`, `CreateUserForm`, `UpdateUserForm`, `AddUserButton`
- **Layout blocks:** Title **Users** + **Add New User**; list of user cards (name, email, role badge, joined date, edit/delete actions); create sheet/dialog; edit sheet/dialog; delete confirmation.
- **RBAC:** Admin only (tab hidden for agents).
- **APIs:** `GET /api/users`; create/update/delete user routes used by web forms.
- **States:** loading skeleton; empty “No team members yet”; load error.
- **Must not include:** Full-width data table as primary layout.

### `(tabs)/profile` — `Mobile/Profile`

- **Web reference:** `apps/dashboard/src/components/Navbar.tsx` (display name + sign out only on web)
- **Layout blocks:** Avatar; name; email; role; **mobile-only** dark mode switch; **Sign out** with confirm sheet.
- **RBAC:** Authenticated.
- **APIs:** `useSession`; `signOut` via Better Auth client.
- **Must not include:** Duplicate Dashboard/Tickets navigation (tabs handle that).

### Tab chrome — `Mobile/Tabs`

- **Web reference:** `Navbar.tsx` nav links (Dashboard, Tickets, Users for admin)
- **Layout blocks:** Bottom tabs with icons — Dashboard, Tickets, Users (admin), Profile; active state uses `primary` token.
- **RBAC:** Users tab omitted for agents (`href: null` pattern in `apps/mobile/app/(tabs)/_layout.tsx`).

## Screen inventory

_Update rows when routes or web parity changes. Run grill-me before major appendix edits._

| Route | User stories | Components | API / hooks | States | Stitch frame | testID prefix |
|-------|--------------|------------|-------------|--------|--------------|---------------|
| `(auth)/login` | Sign in as agent/admin with email/password | Logo, Card, Input, Button, Text | `loginSchema`, Better Auth sign-in | submitting, field errors, root error | `Mobile/Login` | `login-` |
| `(tabs)/index` | View welcome, 5 metrics, 3 charts (7d) | Card, Skeleton, chart placeholders | `GET /api/tickets/metrics?range=7d` | per-card skeleton, zero charts | `Mobile/Dashboard` | `dashboard-` |
| `(tabs)/tickets` | Filter, paginate, sort tickets; show AI-resolved; admin chips | SearchBar, Select, Button, Card, Badge, Pagination | `GET /api/tickets`, `GET /api/agents/online` (admin) | empty, filtered empty, refresh, error | `Mobile/TicketsList` | `tickets-` |
| `tickets/[id]` | Thread, update ticket, assign (admin), summarize, polish reply, send | Badge, Button, Sheet, Textarea, SummaryCard | `GET/PATCH /api/tickets/:id`, messages, AI routes above | summarize disabled, AI off, sending | `Mobile/TicketDetail` | `ticket-detail-` |
| `(tabs)/users` | Admin list/create/edit/delete users | Card, Button, Sheet, Form fields | `GET/POST/PATCH/DELETE /api/users` | admin-only, dialogs, empty | `Mobile/Users` | `users-` |
| `(tabs)/profile` | View account, toggle dark mode (mobile), sign out | Avatar, Switch, Button | session, signOut, color scheme | logout confirm | `Mobile/Profile` | `profile-` |
| Tab chrome | Role-based tabs | Tab bar, icons | session role | hide Users for agent | `Mobile/Tabs` | `tabs-` |

Legacy `apps/mobile/components/ui` may exist until migrated to `@helpdesk/ui-mobile`; Stitch exports target `packages/ui-mobile`.

## Component scope

- **In scope:** `@helpdesk/ui-mobile` primitives (Button, Input, Text, View, Card, Badge, Skeleton) + Stitch exports (filters, ticket cards, chart shells, sheets) into `packages/ui-mobile`
- **Out of scope:** `components/demo/`, customer app UI, features not on web dashboard

## Domain vocabulary

- Ticket status: `open`, `resolved`, `closed` (`TicketStatus` in `@helpdesk/shared` — lowercase in API)
- Ticket categories: `general_question`, `technical_question`, `refund_request` (labels per web `TicketFilterBar`)
- Roles: `admin`, `agent`

## Stitch revision notes

Re-align these Stitch frames with **Screen specifications** (current drift: missing charts, missing Show AI-resolved, wrong dashboard metrics):

- `Mobile/Dashboard`
- `Mobile/TicketsList`
- `Mobile/TicketDetail`
- `Mobile/Users`
- `Mobile/Login`
- `Mobile/Tabs`
- `Mobile/Profile`

```text
Revise <FrameName> at 390px to match stitch/mobile/DESIGN.md "## Screen specifications" for that route.
Web reference components are listed per screen. Use chart tokens chart-1–chart-5. Do not add controls absent from web except Profile dark mode.
```

## Stitch → code

1. **Grill-me / parity Q&A** → update **Parity contract**, **User flows**, **Screen specifications**, and **Screen inventory**
2. Run `bun run theme:build` when tokens/preset change (refreshes spec block only — do not edit inside sync markers)
3. Design in Stitch (390px) → MCP export → `packages/ui-mobile/src/...`
4. Story in `packages/ui-mobile/stories/` when Storybook Native exists
5. Thin screen in `apps/mobile/app/...` wiring APIs from appendix

## Maestro

- Config: `apps/mobile/maestro/config.yaml`
- Flows: `smoke.yaml`; extend with User flow 1 (login → dashboard → tickets → ticket detail)
- Guide: [docs/manual/07-maestro-mobile-testing.md](../../docs/manual/07-maestro-mobile-testing.md)

