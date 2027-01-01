import * as React from "react";
import { View, type ViewProps } from "react-native";

import { Separator } from "@repo/ui-mobile/components/ui/separator";
import { Text } from "@repo/ui-mobile/components/ui/text";
import { cn } from "@repo/ui-mobile/lib/utils";

function Item({ className, ...props }: ViewProps & { className?: string }) {
  return (
    <View
      className={cn("border-border flex flex-row items-center gap-3 rounded-none border p-3", className)}
      {...props}
    />
  );
}

function ItemContent({ className, ...props }: ViewProps & { className?: string }) {
  return <View className={cn("flex-1 gap-1", className)} {...props} />;
}

function ItemTitle({ className, children, ...props }: React.ComponentProps<typeof Text>) {
  return (
    <Text className={cn("text-foreground text-sm font-medium", className)} {...props}>
      {children}
    </Text>
  );
}

function ItemDescription({ className, children, ...props }: React.ComponentProps<typeof Text>) {
  return (
    <Text className={cn("text-muted-foreground text-xs", className)} {...props}>
      {children}
    </Text>
  );
}

function ItemSeparator({ className }: { className?: string }) {
  return <Separator className={className} />;
}

export { Item, ItemContent, ItemDescription, ItemSeparator, ItemTitle };
