import "./global.css";

import * as React from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { Button } from "@repo/ui-mobile/components/ui/button";
import { useThemeFonts } from "@repo/ui-mobile/hooks/use-theme-fonts";

function CatalogSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="border-border mb-6 gap-3 rounded-none border p-4">
      <Text className="text-foreground text-sm font-semibold">{title}</Text>
      {children}
    </View>
  );
}

export function App() {
  const { fontsLoaded } = useThemeFonts();

  if (!fontsLoaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ScrollView className="bg-background flex-1 p-4">
          <CatalogSection title="Button / default">
            <Button testID="catalog-button-default">
              <Text className="text-primary-foreground">Primary</Text>
            </Button>
          </CatalogSection>
          <CatalogSection title="Button / outline">
            <Button variant="outline" testID="catalog-button-outline">
              <Text>Outline</Text>
            </Button>
          </CatalogSection>
          <CatalogSection title="Button / dark surface">
            <View className="dark bg-background p-2">
              <Button testID="catalog-button-dark">
                <Text className="text-primary-foreground">On dark</Text>
              </Button>
            </View>
          </CatalogSection>
        </ScrollView>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
