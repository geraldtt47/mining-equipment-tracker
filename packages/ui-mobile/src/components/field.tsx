import * as React from "react";
import { View, type ViewProps } from "react-native";

import { Label } from "@repo/ui-mobile/components/ui/label";
import { Separator } from "@repo/ui-mobile/components/ui/separator";
import { Text } from "@repo/ui-mobile/components/ui/text";
import { cn } from "@repo/ui-mobile/lib/utils";

function FieldSet({ className, ...props }: ViewProps & { className?: string }) {
  return <View className={cn("flex flex-col gap-4", className)} {...props} />;
}

function FieldLegend({
  className,
  children,
  ...props
}: React.ComponentProps<typeof Text>) {
  return (
    <Text className={cn("text-foreground text-sm font-medium", className)} {...props}>
      {children}
    </Text>
  );
}

function FieldGroup({ className, ...props }: ViewProps & { className?: string }) {
  return <View className={cn("flex flex-col gap-4", className)} {...props} />;
}

function Field({
  className,
  ...props
}: ViewProps & { className?: string; "data-invalid"?: boolean }) {
  return <View className={cn("flex flex-col gap-2", className)} {...props} />;
}

function FieldLabel({ className, ...props }: React.ComponentProps<typeof Label>) {
  return <Label className={cn(className)} {...props} />;
}

function FieldDescription({
  className,
  children,
  ...props
}: React.ComponentProps<typeof Text>) {
  return (
    <Text className={cn("text-muted-foreground text-xs", className)} {...props}>
      {children}
    </Text>
  );
}

function FieldSeparator({
  className,
  children,
  ...props
}: ViewProps & { className?: string; children?: React.ReactNode }) {
  return (
    <View className={cn("relative flex flex-row items-center", className)} {...props}>
      <Separator className="flex-1" />
      {children ? (
        <Text className="text-muted-foreground px-2 text-xs">{children}</Text>
      ) : null}
      <Separator className="flex-1" />
    </View>
  );
}

export {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
};
