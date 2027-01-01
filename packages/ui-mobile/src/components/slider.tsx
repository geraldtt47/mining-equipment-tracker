import * as React from "react";
import { Pressable, View } from "react-native";

import { Text } from "@repo/ui-mobile/components/ui/text";
import { cn } from "@repo/ui-mobile/lib/utils";

type SliderProps = {
  value?: number;
  onValueChange?: (value: number) => void;
  minimumValue?: number;
  maximumValue?: number;
  className?: string;
};

function Slider({
  value = 0,
  onValueChange,
  minimumValue = 0,
  maximumValue = 100,
  className,
}: SliderProps) {
  const ratio = (value - minimumValue) / (maximumValue - minimumValue || 1);

  return (
    <Pressable
      className={cn("bg-muted h-2 w-full rounded-none", className)}
      onPress={(event) => {
        const width = event.nativeEvent.locationX;
        const next = minimumValue + (width / 280) * (maximumValue - minimumValue);
        onValueChange?.(Math.min(maximumValue, Math.max(minimumValue, Math.round(next))));
      }}
    >
      <View
        className="bg-primary h-2 rounded-none"
        style={{ width: `${Math.min(100, Math.max(0, ratio * 100))}%` }}
      />
      <Text className="text-muted-foreground mt-2 text-xs">{value}</Text>
    </Pressable>
  );
}

export { Slider };
