import * as React from "react";
import { TextInput, View } from "react-native";

import { cn } from "@repo/ui-mobile/lib/utils";

type InputOTPProps = {
  length?: number;
  value?: string;
  onChange?: (value: string) => void;
  className?: string;
};

function InputOTP({ length = 6, value = "", onChange, className }: InputOTPProps) {
  const digits = value.padEnd(length, " ").slice(0, length).split("");

  function updateAt(index: number, char: string) {
    const next = digits.slice();
    next[index] = char.slice(-1);
    onChange?.(next.join("").trimEnd());
  }

  return (
    <View className={cn("flex flex-row gap-2", className)}>
      {digits.map((digit, index) => (
        <TextInput
          key={index}
          className="border-border bg-background text-foreground h-10 w-10 rounded-none border text-center"
          maxLength={1}
          keyboardType="number-pad"
          value={digit.trim()}
          onChangeText={(text) => updateAt(index, text)}
        />
      ))}
    </View>
  );
}

export { InputOTP };
