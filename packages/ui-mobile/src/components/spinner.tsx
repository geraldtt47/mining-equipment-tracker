import * as React from "react";
import { ActivityIndicator, type ActivityIndicatorProps } from "react-native";

import { cn } from "@repo/ui-mobile/lib/utils";

function Spinner({
  className,
  ...props
}: ActivityIndicatorProps & { className?: string }) {
  return (
    <ActivityIndicator
      accessibilityLabel="Loading"
      className={cn("text-primary", className)}
      {...props}
    />
  );
}

export { Spinner };
