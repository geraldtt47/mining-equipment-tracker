import * as React from "react";
import { ScrollView, View } from "react-native";

import { Input } from "@repo/ui-mobile/components/ui/input";
import { Text } from "@repo/ui-mobile/components/ui/text";
import { cn } from "@repo/ui-mobile/lib/utils";

type CommandItem = { value: string; label: string; onSelect?: () => void };

function Command({
  items,
  className,
}: {
  items: CommandItem[];
  className?: string;
}) {
  const [query, setQuery] = React.useState("");
  const filtered = items.filter((item) =>
    item.label.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <View className={cn("border-border rounded-none border", className)}>
      <Input
        placeholder="Search..."
        value={query}
        onChangeText={setQuery}
        className="border-0"
      />
      <ScrollView className="max-h-48">
        {filtered.map((item) => (
          <Text
            key={item.value}
            className="text-foreground border-border border-t p-3"
            onPress={item.onSelect}
          >
            {item.label}
          </Text>
        ))}
      </ScrollView>
    </View>
  );
}

export { Command };
