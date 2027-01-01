import * as React from "react";
import { View, type ViewProps } from "react-native";

import { Button } from "@repo/ui-mobile/components/ui/button";
import { Input } from "@repo/ui-mobile/components/ui/input";
import { Textarea } from "@repo/ui-mobile/components/ui/textarea";
import { cn } from "@repo/ui-mobile/lib/utils";

function InputGroup({ className, ...props }: ViewProps & { className?: string }) {
  return (
    <View
      className={cn("border-border flex flex-row items-center rounded-none border", className)}
      {...props}
    />
  );
}

function InputGroupInput(props: React.ComponentProps<typeof Input>) {
  return <Input className="border-0" {...props} />;
}

function InputGroupTextarea(props: React.ComponentProps<typeof Textarea>) {
  return <Textarea className="border-0" {...props} />;
}

function InputGroupAddon({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <View className={cn("px-2", className)}>{children}</View>;
}

function InputGroupButton(props: React.ComponentProps<typeof Button>) {
  return <Button variant="ghost" {...props} />;
}

export {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupTextarea,
};
