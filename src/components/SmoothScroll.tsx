"use client";

import { ReactLenis } from "lenis/react";

// Slow, weighted scrolling — a big part of the "luxury" feel.
export function SmoothScroll({ children }: { children: React.ReactNode }) {
  return (
    <ReactLenis root options={{ lerp: 0.09, smoothWheel: true }}>
      {children}
    </ReactLenis>
  );
}
