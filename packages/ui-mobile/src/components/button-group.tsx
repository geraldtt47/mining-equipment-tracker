import * as React from "react";
import { View, type ViewProps } from "react-native";

import { Separator } from "@repo/ui-mobile/components/ui/separator";
import { cn } from "@repo/ui-mobile/lib/utils";

function ButtonGroup({ className, ...props }: ViewProps & { className?: string }) {
  return (
    <View className={cn("flex flex-row items-center", className)} {...props} />
  );
}

function ButtonGroupSeparator({ className }: { className?: string }) {
  return <Separator orientation="vertical" className={cn("h-6", className)} />;
}

export { ButtonGroup, ButtonGroupSeparator };
