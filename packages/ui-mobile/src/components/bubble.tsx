import * as React from "react";
import { View, type ViewProps } from "react-native";

import { Text } from "@repo/ui-mobile/components/ui/text";
import { cn } from "@repo/ui-mobile/lib/utils";

type BubbleProps = ViewProps & {
  className?: string;
  variant?: "user" | "assistant";
  children?: React.ReactNode;
};

function Bubble({ className, variant = "assistant", children, ...props }: BubbleProps) {
  return (
    <View
      className={cn(
        "max-w-[85%] rounded-none px-3 py-2",
        variant === "user" ? "bg-primary self-end" : "bg-muted self-start",
        className,
      )}
      {...props}
    >
      <Text
        className={cn(
          "text-sm",
          variant === "user" ? "text-primary-foreground" : "text-foreground",
        )}
      >
        {children}
      </Text>
    </View>
  );
}

export { Bubble };
