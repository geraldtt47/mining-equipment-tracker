---
name: Mobile UI
description: UI component patterns for the Expo React Native mobile app using Expo Router and Uniwind
applyTo: apps/mobile/**
---

# Mobile UI Components (Expo + Uniwind)

- Follow repository-wide naming, readability, and comment rules in `.github/instructions/code-standards.instructions.md` (Cursor mirror: `.cursor/rules/code-standards.mdc`).

## Styling

- Use **Uniwind** (Tailwind for React Native) for all styling via the `className` prop on components.
- Avoid raw `StyleSheet.create()` unless Uniwind cannot express the style or for performance-critical style objects.
- Do **not** use web-only Tailwind classes (e.g., `hover:`, `focus-visible:`) — they have no effect on native.
- Use `Platform.OS` to conditionally apply styles for platform differences (iOS vs. Android).

## Navigation (Expo Router)

- All navigation uses **Expo Router** (file-based routing).
- Use `useRouter()` for imperative navigation and `Link` for declarative navigation.
- Route layouts live in `apps/mobile/app/` — each `_layout.tsx` defines the layout for its directory.
- Use `useLocalSearchParams()` to access dynamic route parameters.

```tsx
import { useRouter } from "expo-router";

const router = useRouter();
router.push("/chat/new");
router.replace("/dashboard");
```

## Component patterns

- Use React Native core components (`View`, `Text`, `TextInput`, `ScrollView`, `FlatList`, `Pressable`) as building blocks.
- Do **not** use HTML elements (`div`, `p`, `input`, `button`) — they do not exist in React Native.
- Import primitives from `@repo/ui-mobile` — never `@repo/ui` (DOM).
- Always provide `accessible` and `accessibilityLabel` props on interactive elements that lack visible text labels.

## Press targets (pressto)

- Do **not** import or use `TouchableOpacity`, `TouchableHighlight`, or `TouchableWithoutFeedback` from `react-native`. Use `PressableOpacity` from **pressto** instead of `TouchableOpacity` for fade-on-press.
- Prefer **[pressto](https://github.com/enzomanuelmangano/pressto)** for interactive affordances: `PressableScale` (primary controls, cards), `PressableOpacity` (list rows, text links), `PressableWithoutFeedback` (no visual press animation).
- Use RN **`Pressable`** only when pressto is unsuitable (non-animated hit areas, gesture composition) or inside low-level primitives in `packages/ui-mobile`.
- When screens use pressto, wrap the app (or subtree) with **`PressablesConfig`** from `pressto` in `apps/mobile/app/_layout.tsx` so animation defaults stay consistent.
- Use **`Button`** from `@repo/ui-mobile` for standard submit/actions; custom tap targets follow pressto per above.
- pressto components accept standard pressable accessibility props; keep `accessible` / `accessibilityLabel` on controls without visible labels.
- Motion beyond press feedback (lists, transitions, decorative UI) — see **`.cursor/rules/mobile-reacticx.mdc`**.

```tsx
import { PressableScale, PressableOpacity } from "pressto";

// Forbidden:
// import { TouchableOpacity } from "react-native";
```

## Safe areas

**All screen content must live inside the safe area** — except:

- Native splash screen (`expo-splash-screen` / `app.json` splash assets)
- Intentional full-bleed backgrounds (hero images, maps, immersive media)

Root `app/_layout.tsx` mounts `SafeAreaProvider`. Each screen wraps its content:

```tsx
import { SafeAreaView } from "react-native-safe-area-context";

export default function ChatScreen() {
  return (
    <SafeAreaView className="bg-background flex-1">
      {/* screen content */}
    </SafeAreaView>
  );
}
```

For custom headers or tab bars, use `useSafeAreaInsets()` from `react-native-safe-area-context` instead of `SafeAreaView`.

## Loading states

- Import `Skeleton` from `@repo/ui-mobile/components/ui/skeleton` for list/card first paint — tokens come from `@repo/theme`.
- Use `isLoading` (query) for skeletons — not `isPending` (mutation).
- **Prefer skeleton placeholders** over blank screens on tab navigations and list views.
- Full-screen spinner (`Spinner` or `ActivityIndicator`) only when the **entire screen** depends on a single query with no shell to show.

```tsx
import { Skeleton } from "@repo/ui-mobile/components/ui/skeleton";

if (isLoading) {
  return (
  <>
    <Skeleton className="h-12 w-full" />
    <Skeleton className="mt-2 h-12 w-full" />
  </>
  );
}
```

## Loading states on buttons

- Use `Button` from `@repo/ui-mobile` with `loading={isPending}` and `disabled`.
- Do **not** manually embed `ActivityIndicator` in `Pressable` when `Button.loading` is available.

```tsx
<Button onPress={onSubmit} loading={isPending} disabled={isPending}>
  <Text className="text-primary-foreground">Save</Text>
</Button>
```

## Bottom sheets (@gorhom/bottom-sheet)

Use **[`@gorhom/bottom-sheet`](https://gorhom.dev/react-native-bottom-sheet/) v5** for all **bottom-anchored** sheets (simple forms, filters, pickers, menus that slide up from the bottom).

- **DDA:** Implement and re-export primitives from **`packages/ui-mobile`** only. Apps import `@repo/ui-mobile/components/sheet` (or the documented export path). **Do not** import `@gorhom/bottom-sheet` from `apps/mobile`.
- **App root:** When the app uses bottom sheets, wrap the tree (inside the existing `GestureHandlerRootView`) with **`BottomSheetModalProvider`** in `apps/mobile/app/_layout.tsx`. Peers `react-native-gesture-handler` and `react-native-reanimated` are already on the Expo stack in this repo.
- **`BottomSheetModal`** — default for screen-triggered sheets (present/dismiss via ref).
- **`BottomSheet`** — inline sheet on the same screen when the design is not modal.
- **Forbidden for bottom-anchored UX:** RN `Modal` as the primary pattern, iOS-only `ActionSheetIOS`, or the legacy Dialog-based `Sheet` export until it is migrated to gorhom (see [`packages/ui-mobile/README.md`](../../packages/ui-mobile/README.md)).
- **Centered modals** and confirm/delete stay on **`Dialog`** / **`AlertDialog`** — not bottom sheets.
- Sheet gesture/animation is **gorhom**, not Reacticx — see `.cursor/rules/mobile-reacticx.mdc`.

Forms inside sheets: `.cursor/rules/mobile-forms.mdc` (`BottomSheetScrollView`, keyboard props).

```tsx
// apps/mobile/app/_layout.tsx (when sheets are enabled)
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";

<GestureHandlerRootView style={{ flex: 1 }}>
  <BottomSheetModalProvider>
    {/* SafeAreaProvider, QueryProvider, Stack, … */}
  </BottomSheetModalProvider>
</GestureHandlerRootView>
```

```tsx
// Screen — use @repo/ui-mobile wrappers once implemented; not raw gorhom in apps/
import { BottomSheetModal, BottomSheetScrollView } from "@gorhom/bottom-sheet"; // ❌ in apps/mobile
```

## Sheet vs full-screen forms

Choose container based on form complexity — revisit when forms grow:

| Scenario | Mobile | Web / desktop (see `vite-client-ui.mdc`) |
|---|---|---|
| ≤3–5 fields, simple layout | `@repo/ui-mobile` Sheet (gorhom-backed) | `Dialog` |
| Multi-section, many fields, deep linking | Full screen / route | Full screen / route |
| Confirm / delete | `AlertDialog` | `AlertDialog` |
| Centered modal (not bottom-anchored) | `Dialog` | `Dialog` |

Do **not** default to full-screen forms preemptively. Graduate to a route when a sheet becomes cramped.

## Error states

- Show inline error messages rather than crashing — always handle network and data errors gracefully.
- Use `if (error) return <ErrorView message="..." />` early in the component render to keep the happy path clean.

## Keyboard handling

- Wrap forms in `KeyboardAvoidingView` to prevent the keyboard from obscuring inputs.
- Wrap scrollable forms in `ScrollView` with `keyboardShouldPersistTaps="handled"`.
- Use `behavior="padding"` on iOS and `behavior="height"` on Android, or use `Platform.OS` to switch.

```tsx
import { KeyboardAvoidingView, Platform } from "react-native";

<KeyboardAvoidingView
  behavior={Platform.OS === "ios" ? "padding" : "height"}
  className="flex-1"
>
  {/* form content */}
</KeyboardAvoidingView>
```

## Feedback primitive locations

| Primitive | Package | Not in `packages/theme` |
|---|---|---|
| `Skeleton` | `@repo/ui-mobile` | Theme owns muted/shimmer tokens only |
| `Spinner` | `@repo/ui-mobile` | |
| `Button` (`loading`) | `@repo/ui-mobile` | |
| Bottom sheet (`Sheet`) | `@repo/ui-mobile` (`@gorhom/bottom-sheet` v5 wrapper) | |
| Centered `Dialog` / `AlertDialog` | `@repo/ui-mobile` | |
