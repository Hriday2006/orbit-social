"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/lib/motion/use-scroll-direction";

export interface PinnedSectionProps {
  /** Number of discrete steps tracked across the pinned scroll span. */
  stepCount: number;
  /** Render prop receiving current active step index, total progress (0..1), and click handler to jump steps. */
  children: (state: {
    activeStep: number;
    progress: number;
    isPinnedDesktop: boolean;
    selectStep: (index: number) => void;
  }) => ReactNode;
  className?: string;
}

/**
 * Scroll-pinned storytelling container powered by lazy-loaded GSAP ScrollTrigger on desktop.
 * Gracefully degrades to interactive clickable step navigation on narrow screens or reduced motion.
 */
export function PinnedSection({ stepCount, children, className = "" }: PinnedSectionProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const [activeStep, setActiveStep] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isPinnedDesktop, setIsPinnedDesktop] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || reduced || typeof window === "undefined") return;

    const desktopQuery = window.matchMedia("(min-width: 920px)");
    let cancelled = false;
    let revertCtx: (() => void) | null = null;

    if (desktopQuery.matches) {
      (async () => {
        const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
          import("gsap"),
          import("gsap/ScrollTrigger")
        ]);
        if (cancelled || !containerRef.current) return;

        gsap.registerPlugin(ScrollTrigger);
        const ctx = gsap.context(() => {
          setIsPinnedDesktop(true);
          ScrollTrigger.create({
            trigger: containerRef.current,
            start: "top top+=84",
            end: () => `+=${Math.max(900, (stepCount - 1) * 420)}`,
            pin: true,
            scrub: 0.25,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const p = Math.min(1, Math.max(0, self.progress));
              const nextIndex = Math.min(stepCount - 1, Math.floor(p * stepCount));
              setProgress(p);
              setActiveStep((prev) => (prev === nextIndex ? prev : nextIndex));
            }
          });
        }, containerRef);

        revertCtx = () => ctx.revert();
      })();
    }

    const onResizeChange = () => {
      if (!desktopQuery.matches) {
        revertCtx?.();
        revertCtx = null;
        setIsPinnedDesktop(false);
      }
    };

    desktopQuery.addEventListener("change", onResizeChange);

    return () => {
      cancelled = true;
      desktopQuery.removeEventListener("change", onResizeChange);
      revertCtx?.();
      setIsPinnedDesktop(false);
    };
  }, [reduced, stepCount]);

  const selectStep = (index: number) => {
    const clamped = Math.max(0, Math.min(stepCount - 1, index));
    setActiveStep(clamped);
    setProgress(stepCount <= 1 ? 1 : clamped / (stepCount - 1));
  };

  return (
    <div ref={containerRef} className={className}>
      {children({
        activeStep,
        progress,
        isPinnedDesktop: !reduced && isPinnedDesktop,
        selectStep
      })}
    </div>
  );
}
