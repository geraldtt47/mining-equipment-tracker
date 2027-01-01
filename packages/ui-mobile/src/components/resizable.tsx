import * as React from "react";
import { View, type ViewProps } from "react-native";

import { cn } from "@repo/ui-mobile/lib/utils";

function ResizablePanelGroup({
  className,
  ...props
}: ViewProps & { className?: string }) {
  return <View className={cn("flex flex-1 flex-row", className)} {...props} />;
}

function ResizablePanel({ className, ...props }: ViewProps & { className?: string }) {
  return <View className={cn("flex-1", className)} {...props} />;
}

function ResizableHandle({ className, ...props }: ViewProps & { className?: string }) {
  return <View className={cn("bg-border w-1", className)} {...props} />;
}

export { ResizableHandle, ResizablePanel, ResizablePanelGroup };
