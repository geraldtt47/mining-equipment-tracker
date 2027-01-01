import * as React from "react";
import { ScrollView, type ScrollViewProps } from "react-native";

import { cn } from "@repo/ui-mobile/lib/utils";

function MessageScroller({
  className,
  children,
  ...props
}: ScrollViewProps & { className?: string }) {
  return (
    <ScrollView
      className={cn("flex-1", className)}
      contentContainerClassName="gap-3 p-4"
      {...props}
    >
      {children}
    </ScrollView>
  );
}

export { MessageScroller };
