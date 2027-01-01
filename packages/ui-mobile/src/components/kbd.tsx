import * as React from "react";

import { Text } from "@repo/ui-mobile/components/ui/text";
import { cn } from "@repo/ui-mobile/lib/utils";

function Kbd({
  className,
  children,
  ...props
}: React.ComponentProps<typeof Text>) {
  return (
    <Text
      className={cn(
        "bg-muted text-muted-foreground rounded-none px-1.5 py-0.5 font-mono text-[10px]",
        className,
      )}
      {...props}
    >
      {children}
    </Text>
  );
}

export { Kbd };
