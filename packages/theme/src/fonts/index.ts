import type { FontStack } from "../types/font-stack";
import { outfitStack } from "./stacks/outfit";

export { systemMono } from "./system-mono";
export { outfitStack } from "./stacks/outfit";

export const fontStacks = {
  outfit: outfitStack,
} satisfies Record<string, FontStack>;

export type FontStackName = keyof typeof fontStacks;

export function resolveFontStack(name: FontStackName): FontStack {
  const stack = fontStacks[name];
  if (!stack) {
    throw new Error(`Unknown font stack: ${name}`);
  }
  return stack;
}
