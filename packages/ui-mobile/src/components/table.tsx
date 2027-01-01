import * as React from "react";
import { View, type ViewProps } from "react-native";

import { Text } from "@repo/ui-mobile/components/ui/text";
import { cn } from "@repo/ui-mobile/lib/utils";

function Table({ className, ...props }: ViewProps & { className?: string }) {
  return <View className={cn("w-full", className)} {...props} />;
}

function TableHeader({ className, ...props }: ViewProps & { className?: string }) {
  return <View className={cn("border-border border-b", className)} {...props} />;
}

function TableBody({ className, ...props }: ViewProps & { className?: string }) {
  return <View className={cn(className)} {...props} />;
}

function TableFooter({ className, ...props }: ViewProps & { className?: string }) {
  return <View className={cn("bg-muted/50 border-border border-t", className)} {...props} />;
}

function TableRow({ className, ...props }: ViewProps & { className?: string }) {
  return (
    <View
      className={cn("border-border flex flex-row border-b", className)}
      {...props}
    />
  );
}

function TableHead({
  className,
  children,
  ...props
}: React.ComponentProps<typeof Text>) {
  return (
    <Text className={cn("text-muted-foreground flex-1 p-2 text-xs font-medium", className)} {...props}>
      {children}
    </Text>
  );
}

function TableCell({
  className,
  children,
  ...props
}: React.ComponentProps<typeof Text>) {
  return (
    <Text className={cn("text-foreground flex-1 p-2 text-sm", className)} {...props}>
      {children}
    </Text>
  );
}

export { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow };
