"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";

const ease = [0.22, 1, 0.36, 1] as const;

/** Fades and lifts its children into view once, as they scroll in. */
export function Reveal({
  children,
  delay = 0,
  y = 28,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{ duration: 1.1, ease, delay }}
    >
      {children}
    </motion.div>
  );
}

/** Moves its children vertically at a different speed than the page. */
export function Parallax({
  children,
  speed = 0.2,
  rotate = 0,
  className,
}: {
  children: React.ReactNode;
  speed?: number; // fraction of viewport height travelled across the scroll range
  rotate?: number; // degrees rotated across the scroll range
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [`${speed * 50}vh`, `${-speed * 50}vh`]);
  const r = useTransform(scrollYProgress, [0, 1], [-rotate / 2, rotate / 2]);
  return (
    <motion.div ref={ref} className={className} style={reduce ? undefined : { y, rotate: r }}>
      {children}
    </motion.div>
  );
}

/** Slow zoom-out on load, for the hero image. */
export function SlowZoom({ children, className }: { children: React.ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { scale: 1.12 }}
      animate={{ scale: 1 }}
      transition={{ duration: 2.8, ease }}
    >
      {children}
    </motion.div>
  );
}
