"use client";

import { motion, useMotionValue, useSpring } from "framer-motion";
import Link from "next/link";
import { useRef, type ReactNode } from "react";
import { useLowEndDevice, usePrefersReducedMotion } from "@/lib/motion/use-scroll-direction";

export interface MagneticButtonProps {
  href: string;
  children: ReactNode;
  className?: string;
  strength?: number;
}

/**
 * Interactive magnetic CTA link using spring-driven GPU translation on pointer hover.
 * Disables magnetic pull on touch/low-end devices or when reduced motion is enabled.
 */
export function MagneticButton({
  href,
  children,
  className = "",
  strength = 12
}: MagneticButtonProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const lowEnd = useLowEndDevice();

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 260, damping: 20, mass: 0.5 });
  const y = useSpring(rawY, { stiffness: 260, damping: 20, mass: 0.5 });

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (reduced || lowEnd || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const relX = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const relY = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    rawX.set(Math.max(-1, Math.min(1, relX)) * strength);
    rawY.set(Math.max(-1, Math.min(1, relY)) * strength);
  };

  const reset = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <motion.div
      ref={ref}
      className="magnetic-wrap"
      style={reduced || lowEnd ? undefined : { x, y }}
      onMouseMove={handleMouseMove}
      onMouseLeave={reset}
      whileTap={reduced ? undefined : { scale: 0.97 }}
    >
      <Link href={href} className={className}>
        {children}
      </Link>
    </motion.div>
  );
}
