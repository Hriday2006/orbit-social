"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { useRef, type CSSProperties, type ReactNode } from "react";
import {
  useLowEndDevice,
  usePrefersReducedMotion,
  useSupportsCssScrollTimeline
} from "@/lib/motion/use-scroll-direction";

export interface ParallaxProps {
  children: ReactNode;
  /** Vertical travel distance in px across the viewport pass (positive moves down relative to scroll, negative moves up). */
  offset?: number;
  className?: string;
  style?: CSSProperties;
}

/**
 * GPU transform parallax layer. Prefers native CSS `animation-timeline: view()`
 * when supported, with a Framer Motion `useScroll` + `useTransform` fallback.
 * Falls back cleanly to a static wrapper on reduced motion or low-end/mobile devices.
 */
export function Parallax({ children, offset = 36, className = "", style }: ParallaxProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const lowEnd = useLowEndDevice();
  const supportsCssTimeline = useSupportsCssScrollTimeline();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"]
  });

  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset]);

  if (reduced || lowEnd) {
    return (
      <div ref={ref} className={className} style={style}>
        {children}
      </div>
    );
  }

  if (supportsCssTimeline) {
    return (
      <div
        ref={ref}
        className={`css-scroll-parallax ${className}`}
        style={{
          ...style,
          ["--parallax-from" as string]: `${-offset}px`,
          ["--parallax-to" as string]: `${offset}px`
        }}
      >
        {children}
      </div>
    );
  }

  return (
    <motion.div ref={ref} className={className} style={{ ...style, y }}>
      {children}
    </motion.div>
  );
}
