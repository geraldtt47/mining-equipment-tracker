import * as React from "react";
import { View, type ViewProps } from "react-native";

import { Text } from "@repo/ui-mobile/components/ui/text";
import { cn } from "@repo/ui-mobile/lib/utils";

function Message({ className, ...props }: ViewProps & { className?: string }) {
  return <View className={cn("flex flex-col gap-2", className)} {...props} />;
}

function MessageContent({
  className,
  children,
  ...props
}: ViewProps & { className?: string; children?: React.ReactNode }) {
  return (
    <View className={cn("flex flex-col gap-2", className)} {...props}>
      {children}
    </View>
  );
}

function MessageAuthor({
  className,
  children,
  ...props
}: React.ComponentProps<typeof Text>) {
  return (
    <Text className={cn("text-muted-foreground text-xs font-medium", className)} {...props}>
      {children}
    </Text>
  );
}

function MessageBody({
  className,
  children,
  ...props
}: React.ComponentProps<typeof Text>) {
  return (
    <Text className={cn("text-foreground text-sm", className)} {...props}>
      {children}
    </Text>
  );
}

export { Message, MessageAuthor, MessageBody, MessageContent };
