import { useRouter } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "@repo/ui-mobile/components/ui/button";
import { Input } from "@repo/ui-mobile/components/ui/input";

/**
 * Auth shell for Maestro and Jest until Phase 7 wires Better Auth + API.
 * Stable testIDs: plans/mobile/decisions.md
 */
export function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function handleSubmit() {
    router.replace("/home");
  }

  return (
    <SafeAreaView className="bg-background flex-1">
      <View className="flex-1 justify-center gap-6 px-4" testID="login-brand">
        <Text className="text-foreground text-2xl font-semibold">ConMon</Text>
        <Text className="text-muted-foreground text-sm">
          Sign in to continue (scaffold — API auth in Phase 7)
        </Text>
        <Input
          testID="login-email"
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
        />
        <Input
          testID="login-password"
          secureTextEntry
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
        />
        <Button testID="login-submit" onPress={handleSubmit}>
          <Text className="text-primary-foreground font-medium">Sign in</Text>
        </Button>
      </View>
    </SafeAreaView>
  );
}
