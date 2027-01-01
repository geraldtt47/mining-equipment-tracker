import * as React from "react";
import { Pressable, View, type ViewProps } from "react-native";

import { Button } from "@repo/ui-mobile/components/ui/button";
import { Text } from "@repo/ui-mobile/components/ui/text";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@repo/ui-mobile/components/sheet";
import { cn } from "@repo/ui-mobile/lib/utils";

type SidebarItem = { label: string; onPress?: () => void };

type SidebarProviderProps = ViewProps & {
  className?: string;
  children: React.ReactNode;
};

function SidebarProvider({ className, children, ...props }: SidebarProviderProps) {
  return (
    <View className={cn("flex-1", className)} {...props}>
      {children}
    </View>
  );
}

function Sidebar({
  items,
  title = "Menu",
  className,
}: {
  items: SidebarItem[];
  title?: string;
  className?: string;
}) {
  return (
    <Sheet>
      <SheetTrigger>
        <Button variant="outline" className={className}>
          <Text>{title}</Text>
        </Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>
            <Text className="text-foreground font-medium">{title}</Text>
          </SheetTitle>
        </SheetHeader>
        <View className="mt-4 gap-2">
          {items.map((item) => (
            <Pressable key={item.label} onPress={item.onPress} className="py-2">
              <Text className="text-foreground">{item.label}</Text>
            </Pressable>
          ))}
        </View>
      </SheetContent>
    </Sheet>
  );
}

export { Sidebar, SidebarProvider };
