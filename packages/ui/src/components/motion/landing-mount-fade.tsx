"use client";

import type { ReactNode } from "react";
import FadeContent from "../FadeContent";

type LandingMountFadeProps = {
  children: ReactNode;
  className?: string;
};

export function LandingMountFade({
  children,
  className,
}: LandingMountFadeProps) {
  return (
    <FadeContent
      className={className}
      effect="focus"
      trigger="mount"
      duration={0.9}
      blur={6}
      delay={0.1}
    >
      {children}
    </FadeContent>
  );
}
