import * as React from "react";
import { View, type ViewProps } from "react-native";

import { Text } from "@repo/ui-mobile/components/ui/text";
import { cn } from "@repo/ui-mobile/lib/utils";

type ChartPoint = { label: string; value: number };

type ChartContainerProps = ViewProps & {
  className?: string;
  config?: Record<string, { label?: string; color?: string }>;
  children?: React.ReactNode;
};

function ChartContainer({ className, children, ...props }: ChartContainerProps) {
  return (
    <View className={cn("border-border w-full rounded-none border p-4", className)} {...props}>
      {children}
    </View>
  );
}

function SimpleBarChart({
  data,
  className,
}: {
  data: ChartPoint[];
  className?: string;
}) {
  const max = Math.max(...data.map((point) => point.value), 1);
  return (
    <View className={cn("flex flex-row items-end gap-2", className)}>
      {data.map((point) => (
        <View key={point.label} className="flex-1 items-center gap-1">
          <View
            className="bg-primary w-full rounded-none"
            style={{ height: Math.max(8, (point.value / max) * 120) }}
          />
          <Text className="text-muted-foreground text-[10px]">{point.label}</Text>
        </View>
      ))}
    </View>
  );
}

export { ChartContainer, SimpleBarChart };
