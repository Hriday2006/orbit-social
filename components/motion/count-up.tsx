"use client";

import { useInView } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/motion/use-scroll-direction";

export interface CountUpProps {
  end: number;
  suffix?: string;
  prefix?: string;
  durationMs?: number;
  className?: string;
}

/**
 * Counts smoothly from 0 to `end` once when visible in the viewport.
 * Respects `prefers-reduced-motion` and preserves exact target value for screen readers.
 */
export function CountUp({
  end,
  suffix = "",
  prefix = "",
  durationMs = 1100,
  className = ""
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const reduced = usePrefersReducedMotion();
  const [display, setDisplay] = useState(end);
  const startedRef = useRef(false);

  useEffect(() => {
    if (reduced || !inView || startedRef.current) return;

    startedRef.current = true;
    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(end * eased));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setDisplay(end);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [durationMs, end, inView, reduced]);

  const shownValue = reduced ? end : display;
  const formatted = `${prefix}${shownValue.toLocaleString("en-US")}${suffix}`;
  const fullLabel = `${prefix}${end.toLocaleString("en-US")}${suffix}`;

  return (
    <span ref={ref} className={className} aria-label={fullLabel}>
      {formatted}
    </span>
  );
}
