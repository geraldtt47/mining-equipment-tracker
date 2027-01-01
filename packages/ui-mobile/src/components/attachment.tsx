import * as React from "react";
import { View, type ViewProps } from "react-native";

import { Button } from "@repo/ui-mobile/components/ui/button";
import { Text } from "@repo/ui-mobile/components/ui/text";
import { cn } from "@repo/ui-mobile/lib/utils";

type AttachmentProps = ViewProps & {
  className?: string;
  name: string;
  onRemove?: () => void;
};

function Attachment({ className, name, onRemove, ...props }: AttachmentProps) {
  return (
    <View
      className={cn(
        "border-border bg-muted flex flex-row items-center justify-between gap-2 rounded-none border px-3 py-2",
        className,
      )}
      {...props}
    >
      <Text className="text-foreground flex-1 text-sm">{name}</Text>
      {onRemove ? (
        <Button variant="ghost" size="sm" onPress={onRemove}>
          <Text>Remove</Text>
        </Button>
      ) : null}
    </View>
  );
}

export { Attachment };
