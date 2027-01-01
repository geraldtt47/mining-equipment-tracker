import * as React from "react";
import { View, type ViewProps } from "react-native";

import { Text } from "@repo/ui-mobile/components/ui/text";
import { cn } from "@repo/ui-mobile/lib/utils";

function NavigationMenu({ className, children, ...props }: ViewProps & { className?: string }) {
  return (
    <View className={cn("flex flex-row flex-wrap gap-2", className)} {...props}>
      {children}
    </View>
  );
}

function NavigationMenuItem({
  className,
  children,
  onPress,
}: {
  className?: string;
  children: React.ReactNode;
  onPress?: () => void;
}) {
  return (
    <Text className={cn("text-foreground text-sm", className)} onPress={onPress}>
      {children}
    </Text>
  );
}

export { NavigationMenu, NavigationMenuItem };
