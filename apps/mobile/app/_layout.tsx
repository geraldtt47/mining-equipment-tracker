import "../global.css"

import { createHeadlessConfig, setHeadlessConfig } from "@repo/shared/config"
import { QueryProvider } from "@/lib/query-provider"
import { useThemeFonts } from "@repo/ui-mobile/hooks/use-theme-fonts"
import { Stack } from "expo-router"
import { GestureHandlerRootView } from "react-native-gesture-handler"
import { SafeAreaProvider } from "react-native-safe-area-context"

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL ?? ""
if (apiBaseUrl) {
  setHeadlessConfig(createHeadlessConfig(apiBaseUrl))
}

export default function RootLayout() {
  const { fontsLoaded } = useThemeFonts()

  if (!fontsLoaded) {
    return null
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryProvider>
          <Stack screenOptions={{ headerShown: false }} />
        </QueryProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
