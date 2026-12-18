"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import type { ReactNode } from "react";
import { usePrefersReducedMotion } from "@/lib/motion/use-scroll-direction";

export interface RevealProps extends Omit<HTMLMotionProps<"div">, "initial" | "whileInView" | "viewport"> {
  children: ReactNode;
  delay?: number;
  duration?: number;
  y?: number;
  scale?: number;
  once?: boolean;
  amount?: number;
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/**
 * Scroll-reveal container using GPU-only transform & opacity transitions.
 * Renders content immediately visible when `prefers-reduced-motion` is enabled.
 */
export function Reveal({
  children,
  delay = 0,
  duration = 0.32,
  y = 18,
  scale = 0.985,
  once = true,
  amount = 0.16,
  className = "",
  ...props
}: RevealProps) {
  const reduced = usePrefersReducedMotion();

  if (reduced) {
    return (
      <div className={className} {...(props as React.HTMLAttributes<HTMLDivElement>)}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y, scale }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once, amount }}
      transition={{ duration, delay, ease: EASE_OUT }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

/**
 * Staggered viewport entrance wrapper for grids of cards and metrics.
 */
export function StaggerGrid({
  children,
  className = "",
  stagger = 0.06,
  once = true
}: {
  children: ReactNode;
  className?: string;
  stagger?: number;
  once?: boolean;
}) {
  const reduced = usePrefersReducedMotion();
  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once, amount: 0.14 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: stagger
          }
        }
      }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Individual card/item inside `StaggerGrid`, animating fade, slide, and subtle scale.
 */
export function StaggerItem({
  children,
  className = ""
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: 20, scale: 0.975 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.36, ease: EASE_OUT }
        }
      }}
    >
      {children}
    </motion.div>
  );
}
