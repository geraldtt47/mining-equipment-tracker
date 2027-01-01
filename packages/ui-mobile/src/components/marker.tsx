import * as React from "react";
import { View, type ViewProps } from "react-native";

import { cn } from "@repo/ui-mobile/lib/utils";

function Marker({ className, ...props }: ViewProps & { className?: string }) {
  return <View className={cn("bg-primary size-2 rounded-none", className)} {...props} />;
}

export { Marker };
