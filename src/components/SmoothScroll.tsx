"use client";

import { ReactLenis } from "lenis/react";

// heavier scrolling, does a lot for the premium feel
export function SmoothScroll({ children }: { children: React.ReactNode }) {
  return (
    <ReactLenis root options={{ lerp: 0.09, smoothWheel: true }}>
      {children}
    </ReactLenis>
  );
}
