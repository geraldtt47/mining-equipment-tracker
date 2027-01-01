import * as React from "react";
import { ScrollView, type ScrollViewProps } from "react-native";

import { cn } from "@repo/ui-mobile/lib/utils";

function ScrollArea({
  className,
  children,
  ...props
}: ScrollViewProps & { className?: string }) {
  return (
    <ScrollView
      className={cn("relative overflow-hidden", className)}
      showsVerticalScrollIndicator={false}
      {...props}
    >
      {children}
    </ScrollView>
  );
}

export { ScrollArea };
