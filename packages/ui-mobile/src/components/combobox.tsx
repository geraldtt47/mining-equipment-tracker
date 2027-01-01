import * as React from "react";
import { ScrollView, View, type ViewProps } from "react-native";

import { Input } from "@repo/ui-mobile/components/ui/input";
import { Text } from "@repo/ui-mobile/components/ui/text";
import { cn } from "@repo/ui-mobile/lib/utils";

type ComboboxProps = {
  options: string[];
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  className?: string;
};

function Combobox({
  options,
  value,
  onValueChange,
  placeholder,
  className,
}: ComboboxProps) {
  const [query, setQuery] = React.useState(value ?? "");
  const filtered = options.filter((option) =>
    option.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <View className={cn("gap-2", className)}>
      <Input
        placeholder={placeholder}
        value={query}
        onChangeText={(text) => {
          setQuery(text);
          onValueChange?.(text);
        }}
      />
      <ScrollView className="border-border max-h-40 rounded-none border">
        {filtered.map((option) => (
          <Text
            key={option}
            className="text-foreground border-border border-b p-2"
            onPress={() => {
              setQuery(option);
              onValueChange?.(option);
            }}
          >
            {option}
          </Text>
        ))}
      </ScrollView>
    </View>
  );
}

export { Combobox };
