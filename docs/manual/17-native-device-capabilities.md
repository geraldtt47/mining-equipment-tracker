# 17 — Native device capabilities (mobile)

## When to use

- Adding or changing **OS-level** behavior in `apps/mobile`: local notifications, camera/media library, haptics, share sheet, etc.
- **Not** for manager **email** notification rules — those live in the API, pg-boss, and `/admin/notifications` ([system-architecture.md](../product/system-architecture.md)).

Scoped Cursor rule: [`.cursor/rules/mobile-native-capabilities.mdc`](../../.cursor/rules/mobile-native-capabilities.mdc).

## Module layout (capability-first)

| Module                          | Owns                                                           | Permission helpers           |
| ------------------------------- | -------------------------------------------------------------- | ---------------------------- |
| `notifications.ts`              | Handler, Android channels, schedule/cancel local notifications | Notification permission only |
| `camera.ts` / `media-picker.ts` | Capture or pick images (e.g. inspection evidence)              | Camera / photos only         |
| `haptics.ts`                    | Semantic haptic feedback                                       | Usually none                 |
| `bluetooth.ts`, …               | **YAGNI** — add only when product requires                     | Co-located with that API     |

Avoid a monolithic `permissions.ts` that centralizes every `request*Async`. Optional thin [`lib/permissions/`](../../apps/mobile/lib/) for shared types, `openAppSettings()`, and generic “denied” copy — not feature request logic.

## Facade boundary

- Screens and components import **`@/lib/<capability>`**.
- **`expo-notifications`**, **`expo-image-picker`**, **`expo-haptics`**, etc. appear only inside the matching lib module (same pattern as web [`apps/web/src/lib/toast.ts`](../../apps/web/src/lib/toast.ts) vs Sonner).

## When to request permission

- **In user context** — toggle on, button tap, first use of camera — not at app cold start (unless product explicitly requires it).
- Use **`ensure*Permission`** helpers that check current status before calling the system dialog.

## Local notifications pattern (STEPS §52–53 shape)

Reference flow distilled from the Pegasus calorie-tracker course (`STEPS.md` §52–53, external). Paths below are **ConMon** conventions (`apps/mobile/lib/`, `@/` aliases).

### 1. Lib module (`notifications.ts`)

- Call **`configureNotifications()`** once (e.g. from root layout bootstrap) to set `Notifications.setNotificationHandler({ ... })`.
- Export **`ensureNotificationPermission()`** — returns explicit grant/deny (and `canAskAgain` when useful); do not throw on user denial.
- Export **`schedule*()`** / **`cancel*()`** next to permission checks — scheduling runs only after grant.
- Cancel-all before rescheduling when replacing daily triggers avoids duplicate notifications.

### 2. UI toggle (ReminderToggle-style)

- **`Switch`** (or settings row) lives in **components**; imports `@/lib/notifications` only.
- On **enable:** `ensureNotificationPermission()` → if granted, `schedule*()`; if denied, leave switch off and show copy (optionally link to Settings via shared permission helper).
- On **disable:** `cancel*()` without re-requesting permission.
- Persist user preference (AsyncStorage or domain storage) separately from OS permission state.

### 3. Platform and build limits

| Topic               | Guidance                                                                                                                                                                                                                                                    |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Simulator / Expo Go | Local notifications need a **development client** on a **physical device** for reliable testing; do not assume Expo Go.                                                                                                                                     |
| Android emulator    | Often no notification delivery — test on device before release.                                                                                                                                                                                             |
| New native module   | `bunx expo install expo-notifications` (etc.) + **rebuild dev client** — see [mobile-expo-dev.mdc](../../.cursor/rules/mobile-expo-dev.mdc). OTA alone cannot add native code — [../manual/16-mobile-cicd-roadmap.md](../manual/16-mobile-cicd-roadmap.md). |

Optional dev-only guard (hide toggle on broken platforms) is fine during development; remove before shipping Android if product requires reminders on device.

## ConMon product vs local OS APIs

| Concern                               | Where it lives                                                                             |
| ------------------------------------- | ------------------------------------------------------------------------------------------ |
| Manager email on inspection/breakdown | API, `SiteNotificationSetting`, pg-boss `send-manager-alert`                               |
| Artisan PWA / future mobile push      | Not implemented in MVP email path — if added later, still use `@/lib/notifications` facade |
| Inspection photo attach               | `@/lib/camera` (when mobile inspection ships)                                              |

## Testing

- **Pure logic** (trigger times, ID lists, cancel rules): `apps/mobile/lib/**/__tests__/` with Jest — [mobile-unit-testing.md](../testing/mobile-unit-testing.md).
- **Permission + schedule integration:** manual on device; Maestro for UI toggle flows when stable `testID`s exist — [07-maestro-mobile-testing.md](./07-maestro-mobile-testing.md).

## Environment

Use `EXPO_PUBLIC_*` via documented mobile env — [plans/mobile/README.md](../../plans/mobile/README.md) and `apps/mobile/.env.example`. Restart Metro after env changes ([09-mobile-app-scaffold.md](./09-mobile-app-scaffold.md)).

## Related

- [09 — Mobile app scaffold](./09-mobile-app-scaffold.md)
- [11 — Loading and feedback states](./11-loading-and-feedback-states.md)
- [plans/mobile/decisions.md](../../plans/mobile/decisions.md)
