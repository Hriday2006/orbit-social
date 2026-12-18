"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

export type ScrollDirection = "up" | "down";

export interface UseScrollDirectionOptions {
  /** Minimum delta in px before toggling direction. Defaults to 10. */
  threshold?: number;
  /** ScrollY offset (px) after which `isScrolled` becomes true. Defaults to 48. */
  scrolledOffset?: number;
}

/**
 * Tracks scroll direction and scrolled threshold cleanly using rAF throttling
 * and passive scroll listeners, updating state only when values flip.
 */
export function useScrollDirection({
  threshold = 10,
  scrolledOffset = 48
}: UseScrollDirectionOptions = {}) {
  const [direction, setDirection] = useState<ScrollDirection>("up");
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;

    const update = () => {
      const currentY = window.scrollY;
      const scrolledNow = currentY > scrolledOffset;
      setIsScrolled((prev) => (prev === scrolledNow ? prev : scrolledNow));

      const diff = currentY - lastY;
      if (Math.abs(diff) >= threshold) {
        const nextDir: ScrollDirection = diff > 0 && currentY > scrolledOffset ? "down" : "up";
        setDirection((prev) => (prev === nextDir ? prev : nextDir));
        lastY = currentY;
      } else if (currentY <= 4) {
        setDirection((prev) => (prev === "up" ? prev : "up"));
        lastY = currentY;
      }

      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };

    const rafId = window.requestAnimationFrame(update);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, [threshold, scrolledOffset]);

  return { direction, isScrolled };
}

function subscribeReducedMotion(callback: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", callback);
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-reduced-motion"]
  });
  return () => {
    media.removeEventListener("change", callback);
    observer.disconnect();
  };
}

function getReducedMotionSnapshot() {
  return (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.dataset.reducedMotion === "true"
  );
}

/**
 * Respects both OS `prefers-reduced-motion` and Orbit's `data-reduced-motion="true"` setting.
 */
export function usePrefersReducedMotion() {
  return useSyncExternalStore(subscribeReducedMotion, getReducedMotionSnapshot, () => false);
}

function subscribeResize(callback: () => void) {
  window.addEventListener("resize", callback, { passive: true });
  return () => window.removeEventListener("resize", callback);
}

function getLowEndSnapshot() {
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean };
    deviceMemory?: number;
  };
  const saveData = Boolean(nav.connection?.saveData);
  const lowCores = typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 2;
  const lowMem = typeof nav.deviceMemory === "number" && nav.deviceMemory <= 2;
  const narrow = window.innerWidth < 740;
  return saveData || lowCores || lowMem || narrow;
}

/**
 * Detects constrained hardware, Save-Data mode, or narrow mobile viewports
 * so heavy ambient visuals fall back to lightweight static gradients.
 */
export function useLowEndDevice() {
  return useSyncExternalStore(subscribeResize, getLowEndSnapshot, () => false);
}

const noopSubscribe = () => () => {};
function getCssScrollTimelineSnapshot() {
  return (
    typeof CSS !== "undefined" &&
    typeof CSS.supports === "function" &&
    CSS.supports("animation-timeline", "view()")
  );
}

/**
 * Feature-detects native CSS scroll-driven `animation-timeline: view()`.
 */
export function useSupportsCssScrollTimeline() {
  return useSyncExternalStore(noopSubscribe, getCssScrollTimelineSnapshot, () => false);
}
