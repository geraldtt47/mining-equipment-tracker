"use client";

import type { ReactNode } from "react";
import FadeContent from "../FadeContent";

type AuthMountFadeProps = {
  children: ReactNode;
  className?: string;
};

export function AuthMountFade({ children, className }: AuthMountFadeProps) {
  return (
    <FadeContent
      className={className}
      effect="fade"
      trigger="mount"
      duration={0.65}
      blur={4}
      initialOpacity={0}
    >
      {children}
    </FadeContent>
  );
}
