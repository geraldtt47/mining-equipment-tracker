import * as React from "react";
import { View } from "react-native";

import { Input } from "@repo/ui-mobile/components/ui/input";
import { Text } from "@repo/ui-mobile/components/ui/text";
import { cn } from "@repo/ui-mobile/lib/utils";

type CalendarProps = {
  value?: string;
  onChange?: (value: string) => void;
  className?: string;
};

/** Native date entry — swap for `@react-native-community/datetimepicker` in product apps. */
function Calendar({ value, onChange, className }: CalendarProps) {
  return (
    <View className={cn("gap-2", className)}>
      <Text className="text-muted-foreground text-xs">Date (YYYY-MM-DD)</Text>
      <Input
        placeholder="2026-07-29"
        value={value}
        onChangeText={onChange}
        keyboardType="numbers-and-punctuation"
      />
    </View>
  );
}

export { Calendar };
