import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { View, type ViewProps } from "react-native";

import { cn } from "@repo/ui-mobile/lib/utils";
import { Text } from "@repo/ui-mobile/components/ui/text";

function Empty({ className, ...props }: ViewProps & { className?: string }) {
  return (
    <View
      className={cn(
        "border-border flex w-full min-w-0 flex-1 flex-col items-center justify-center gap-4 rounded-none border border-dashed p-6",
        className,
      )}
      {...props}
    />
  );
}

function EmptyHeader({ className, ...props }: ViewProps & { className?: string }) {
  return (
    <View className={cn("flex max-w-sm flex-col items-center gap-2", className)} {...props} />
  );
}

const emptyMediaVariants = cva("mb-2 flex shrink-0 items-center justify-center", {
  variants: {
    variant: {
      default: "bg-transparent",
      icon: "bg-muted flex size-8 items-center justify-center rounded-none",
    },
  },
  defaultVariants: { variant: "default" },
});

function EmptyMedia({
  className,
  variant = "default",
  ...props
}: ViewProps & VariantProps<typeof emptyMediaVariants> & { className?: string }) {
  return <View className={cn(emptyMediaVariants({ variant, className }))} {...props} />;
}

function EmptyTitle({ className, children, ...props }: React.ComponentProps<typeof Text>) {
  return (
    <Text className={cn("text-foreground text-sm font-medium", className)} {...props}>
      {children}
    </Text>
  );
}

function EmptyDescription({ className, children, ...props }: React.ComponentProps<typeof Text>) {
  return (
    <Text className={cn("text-muted-foreground text-xs", className)} {...props}>
      {children}
    </Text>
  );
}

function EmptyContent({ className, ...props }: ViewProps & { className?: string }) {
  return (
    <View
      className={cn("flex w-full max-w-sm min-w-0 flex-col items-center gap-2.5", className)}
      {...props}
    />
  );
}

export { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle };
