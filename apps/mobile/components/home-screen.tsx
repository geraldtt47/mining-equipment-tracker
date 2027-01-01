import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "@repo/ui-mobile/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@repo/ui-mobile/components/ui/card";

/**
 * Post-login shell: assignment list placeholder until Artisan flows ship.
 */
export function HomeScreen() {
  const [isDark, setIsDark] = useState(false);
  const [isDashboardLoading, setIsDashboardLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsDashboardLoading(false), 150);
    return () => clearTimeout(timer);
  }, []);

  return (
    <SafeAreaView className={`bg-background flex-1 ${isDark ? "dark" : ""}`}>
      <StatusBar style={isDark ? "light" : "dark"} />
      {isDashboardLoading ? (
        <View testID="dashboard-loading" className="flex-1 items-center justify-center">
          <Text className="text-muted-foreground text-sm">Loading…</Text>
        </View>
      ) : (
        <View className="flex-1 px-4 pt-4" testID="assignment-list">
          <Text className="text-foreground mb-4 text-lg font-semibold">
            Your assignments
          </Text>
          <Card className="border-border">
            <CardHeader>
              <CardTitle>
                <Text className="text-foreground text-lg font-semibold">
                  @repo/ui-mobile
                </Text>
              </CardTitle>
              <CardDescription>
                <Text className="text-muted-foreground text-sm">
                  Expo + Uniwind + tokens from @repo/theme
                </Text>
              </CardDescription>
            </CardHeader>
            <CardContent className="gap-4">
              <Button
                testID="demo-primary-button"
                onPress={() => setIsDark((previous) => !previous)}
              >
                <Text className="text-primary-foreground">Toggle theme</Text>
              </Button>
              <Text className="text-muted-foreground text-xs">
                Current: {isDark ? "dark" : "light"}
              </Text>
            </CardContent>
          </Card>
        </View>
      )}
    </SafeAreaView>
  );
}
