import * as React from "react";
import { View } from "react-native";

import { Text } from "@repo/ui-mobile/components/ui/text";
import { cn } from "@repo/ui-mobile/lib/utils";

type Crumb = { label: string; onPress?: () => void };

function Breadcrumb({ items, className }: { items: Crumb[]; className?: string }) {
  return (
    <View className={cn("flex flex-row flex-wrap items-center gap-1", className)}>
      {items.map((item, index) => (
        <React.Fragment key={`${item.label}-${index}`}>
          <Text className="text-foreground text-sm" onPress={item.onPress}>
            {item.label}
          </Text>
          {index < items.length - 1 ? (
            <Text className="text-muted-foreground text-sm">/</Text>
          ) : null}
        </React.Fragment>
      ))}
    </View>
  );
}

export { Breadcrumb };
