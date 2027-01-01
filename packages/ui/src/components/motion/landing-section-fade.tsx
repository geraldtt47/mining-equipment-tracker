"use client";

import type { ReactNode } from "react";
import FadeContent, {
  type FadeContentStaggerFrom,
} from "../FadeContent";

type LandingSectionFadeProps = {
  children: ReactNode;
  className?: string;
  stagger?: number;
  staggerFrom?: FadeContentStaggerFrom;
};

export function LandingSectionFade({
  children,
  className,
  stagger = 0,
  staggerFrom = "start",
}: LandingSectionFadeProps) {
  return (
    <FadeContent
      className={className}
      effect="focus"
      trigger="scroll"
      once
      threshold={0.12}
      duration={0.85}
      blur={8}
      stagger={stagger}
      staggerFrom={staggerFrom}
    >
      {children}
    </FadeContent>
  );
}
