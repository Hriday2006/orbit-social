"use client";

import { useEffect, useRef } from "react";
import { useLowEndDevice, usePrefersReducedMotion } from "@/lib/motion/use-scroll-direction";

interface ParticleNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  orbitAngle: number;
  orbitSpeed: number;
  toneIndex: 0 | 1 | 2;
}

function readPaletteTokens() {
  const styles = getComputedStyle(document.documentElement);
  const accent = styles.getPropertyValue("--accent").trim();
  const warm = styles.getPropertyValue("--accent-warm").trim();
  const lavender = styles.getPropertyValue("--accent-lavender").trim();
  const border = styles.getPropertyValue("--border-strong").trim();
  return [accent || border, warm || accent, lavender || accent] as const;
}

/**
 * Lazy-loaded ambient canvas background rendering slow-drifting orbital nodes,
 * soft radial aurora glows, and delicate constellation filaments.
 * Automatically pauses when offscreen/hidden, adapts to `data-theme`, and
 * falls back to static gradient on reduced-motion or mobile/low-end devices.
 */
export function DynamicBackground({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();
  const lowEnd = useLowEndDevice();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reduced || lowEnd) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let palette = readPaletteTokens();
    let visible = true;
    let rafId = 0;

    const nodes: ParticleNode[] = Array.from({ length: 28 }, (_, index) => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00028,
      vy: (Math.random() - 0.5) * 0.00028,
      radius: 1.8 + (index % 4) * 0.85,
      orbitAngle: Math.random() * Math.PI * 2,
      orbitSpeed: (0.002 + Math.random() * 0.003) * (index % 2 === 0 ? 1 : -1),
      toneIndex: (index % 3) as 0 | 1 | 2
    }));

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = parent.clientWidth;
      height = parent.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = () => {
      if (!visible || document.hidden || width === 0 || height === 0) {
        rafId = 0;
        return;
      }

      ctx.clearRect(0, 0, width, height);

      const t = performance.now() * 0.00025;
      const orbX = width * (0.28 + Math.sin(t) * 0.08);
      const orbY = height * (0.34 + Math.cos(t * 1.15) * 0.07);
      const grad = ctx.createRadialGradient(orbX, orbY, 10, orbX, orbY, Math.max(width, height) * 0.45);
      ctx.save();
      ctx.globalAlpha = 0.14;
      grad.addColorStop(0, palette[0]);
      grad.addColorStop(1, "transparent");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();

      const positions: { px: number; py: number; node: ParticleNode }[] = [];

      for (const node of nodes) {
        node.x += node.vx;
        node.y += node.vy;
        node.orbitAngle += node.orbitSpeed;

        if (node.x < -0.05) node.x = 1.05;
        if (node.x > 1.05) node.x = -0.05;
        if (node.y < -0.05) node.y = 1.05;
        if (node.y > 1.05) node.y = -0.05;

        const px = node.x * width + Math.cos(node.orbitAngle) * 14;
        const py = node.y * height + Math.sin(node.orbitAngle) * 14;
        positions.push({ px, py, node });
      }

      ctx.lineWidth = 1;
      for (let i = 0; i < positions.length; i++) {
        for (let j = i + 1; j < positions.length; j++) {
          const a = positions[i];
          const b = positions[j];
          const dist = Math.hypot(a.px - b.px, a.py - b.py);
          if (dist < 145) {
            ctx.save();
            ctx.globalAlpha = ((145 - dist) / 145) * 0.22;
            ctx.strokeStyle = palette[a.node.toneIndex];
            ctx.beginPath();
            ctx.moveTo(a.px, a.py);
            ctx.lineTo(b.px, b.py);
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      for (const { px, py, node } of positions) {
        ctx.save();
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = palette[node.toneIndex];
        ctx.beginPath();
        ctx.arc(px, py, node.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    const startLoop = () => {
      if (!rafId && visible && !document.hidden) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        startLoop();
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible) startLoop();
      },
      { threshold: 0.02 }
    );
    io.observe(canvas);

    const themeObserver = new MutationObserver(() => {
      palette = readPaletteTokens();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"]
    });

    resize();
    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    startLoop();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      io.disconnect();
      themeObserver.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [lowEnd, reduced]);

  if (reduced || lowEnd) return null;

  return <canvas ref={canvasRef} className={`dynamic-bg-canvas ${className}`} aria-hidden="true" />;
}
