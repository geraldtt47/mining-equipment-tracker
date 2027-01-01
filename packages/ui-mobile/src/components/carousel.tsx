import * as React from "react";
import { ScrollView, View, type ViewProps } from "react-native";

import { cn } from "@repo/ui-mobile/lib/utils";

function Carousel({
  className,
  children,
  ...props
}: ViewProps & { className?: string }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className={cn("w-full", className)}
      {...props}
    >
      <View className="flex flex-row gap-4">{children}</View>
    </ScrollView>
  );
}

function CarouselItem({ className, ...props }: ViewProps & { className?: string }) {
  return <View className={cn("w-72 shrink-0", className)} {...props} />;
}

export { Carousel, CarouselItem };
