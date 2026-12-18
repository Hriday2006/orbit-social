"use client";

import { motion, useMotionValue, useSpring } from "framer-motion";
import {
  ArrowRight,
  Command,
  Film,
  Lock,
  MessageSquare,
  Monitor,
  Moon,
  ShieldCheck,
  Smile,
  Sparkles,
  Sun
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CountUp } from "@/components/motion/count-up";
import { MagneticButton } from "@/components/motion/magnetic-button";
import { Parallax } from "@/components/motion/parallax";
import { PinnedSection } from "@/components/motion/pinned-section";
import { Reveal, StaggerGrid, StaggerItem } from "@/components/motion/reveal";
import {
  useLowEndDevice,
  usePrefersReducedMotion,
  useScrollDirection
} from "@/lib/motion/use-scroll-direction";
import { LANDING_TOUR_STEPS, LandingPhonePreview } from "./landing-phone-preview";

const DynamicBackground = dynamic(
  () => import("@/components/motion/dynamic-background").then((mod) => mod.DynamicBackground),
  { ssr: false }
);

export interface LandingStats {
  users: number;
  posts: number;
  reels: number;
}

const FEATURES = [
  {
    icon: Sparkles,
    title: "24-hour Ephemeral Stories",
    description:
      "Share quick studio notes, photos, or reels with segmented progress timers, Close Friends scoping, and inline GIF replies."
  },
  {
    icon: Smile,
    title: "Smart Emoji & GIF Composer",
    description:
      "Type less, express more. Insert native emojis or search trending GIPHY stickers in DMs, post comments, and story replies."
  },
  {
    icon: ShieldCheck,
    title: "Privacy You Actually Control",
    description:
      "Turn on private accounts, curb DMs, mute or block accounts, hide like counts, and filter hidden words across comments and chat."
  },
  {
    icon: Film,
    title: "Fluid Vertical Reels",
    description:
      "Autoplay-in-view video player with mute memory, creator follow actions, threaded reply sheets, and instant link sharing."
  },
  {
    icon: MessageSquare,
    title: "Multi-Person Post Sharing",
    description:
      "Forward posts and reels directly to one or more friends as clickable preview cards without leaving your conversation."
  },
  {
    icon: Command,
    title: "Command Palette & Adaptive Theme",
    description:
      "Press Ctrl/Cmd+K to jump anywhere in milliseconds, paired with high-contrast Light, Dark, and System themes."
  }
];

const WORKFLOW_CARDS = [
  {
    tag: "01 / Creation",
    title: "Post photo stories, reels, or moods in seconds",
    copy: "One unified Create studio across desktop and mobile bottom sheets keeps capturing effortless.",
    metric: "Under 3 taps"
  },
  {
    tag: "02 / Connection",
    title: "Send reels and posts straight into DM threads",
    copy: "Shared content renders as interactive preview cards that open cleanly to the exact post or reel.",
    metric: "Realtime sync"
  },
  {
    tag: "03 / Discovery",
    title: "Switch cleanly between For You, Reels, People & Tags",
    copy: "Zero cluttered menus. Explore curates trending conversations and hashtags with live search dropdowns.",
    metric: "⌘K Quick Jump"
  },
  {
    tag: "04 / Boundaries",
    title: "Hidden words, Close Friends & Quiet Mode built in",
    copy: "Every setting in /settings maps directly to database rules so your boundaries stay respected everywhere.",
    metric: "RLS enforced"
  },
  {
    tag: "05 / Craft",
    title: "Respectful motion with 4.5:1 contrast in every mode",
    copy: "GPU-only transforms, lazy-loaded media, and instant fallback when reduced motion is preferred.",
    metric: "Zero jank"
  }
];

type ThemePreference = "light" | "dark" | "system";

function applyThemeChoice(choice: ThemePreference) {
  window.localStorage.setItem("orbit-theme-mode", choice);
  const dark =
    choice === "dark" ||
    (choice === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  window.localStorage.setItem("orbit-theme", dark ? "dark" : "light");
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}

function readThemePreference(): ThemePreference {
  const saved = window.localStorage.getItem("orbit-theme-mode");
  if (saved === "light" || saved === "dark" || saved === "system") return saved;
  return "system";
}

function subscribeThemeStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

export function PublicLandingPage({ stats }: { stats: LandingStats }) {
  const reduced = usePrefersReducedMotion();
  const lowEnd = useLowEndDevice();
  const { isScrolled } = useScrollDirection({ scrolledOffset: 24 });
  const storedThemeMode = useSyncExternalStore(
    subscribeThemeStorage,
    readThemePreference,
    () => "system" as ThemePreference
  );
  const [selectedTheme, setSelectedTheme] = useState<ThemePreference | null>(null);
  const themeMode = selectedTheme ?? storedThemeMode;

  // Mouse-reactive soft ambient blob coordinates
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const mouseXOpposite = useMotionValue(0);
  const blobX = useSpring(mouseX, { stiffness: 70, damping: 24 });
  const blobY = useSpring(mouseY, { stiffness: 70, damping: 24 });
  const blobXOpposite = useSpring(mouseXOpposite, { stiffness: 60, damping: 24 });

  // Horizontal scroll showcase ref (GSAP ScrollTrigger scrubbed on desktop)
  const hSectionRef = useRef<HTMLDivElement>(null);
  const hTrackRef = useRef<HTMLDivElement>(null);
  const [hProgress, setHProgress] = useState(0);

  useEffect(() => {
    const section = hSectionRef.current;
    const track = hTrackRef.current;
    if (!section || !track || reduced || typeof window === "undefined") return;

    const mq = window.matchMedia("(min-width: 920px)");
    if (!mq.matches) return;

    let cancelled = false;
    let revertCtx: (() => void) | null = null;

    (async () => {
      const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger")
      ]);
      if (cancelled || !hSectionRef.current || !hTrackRef.current) return;

      gsap.registerPlugin(ScrollTrigger);
      const ctx = gsap.context(() => {
        const getTravel = () => {
          const trackEl = hTrackRef.current;
          const wrapEl = hSectionRef.current;
          if (!trackEl || !wrapEl) return 0;
          return Math.max(0, trackEl.scrollWidth - wrapEl.clientWidth + 64);
        };

        gsap.to(hTrackRef.current, {
          x: () => -getTravel(),
          ease: "none",
          scrollTrigger: {
            trigger: hSectionRef.current,
            start: "top top+=80",
            end: () => `+=${Math.max(700, getTravel())}`,
            pin: true,
            scrub: 0.4,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => setHProgress(self.progress)
          }
        });
      }, hSectionRef);

      revertCtx = () => ctx.revert();
    })();

    const onMediaChange = () => {
      if (!mq.matches) {
        revertCtx?.();
        revertCtx = null;
      }
    };

    mq.addEventListener("change", onMediaChange);

    return () => {
      cancelled = true;
      mq.removeEventListener("change", onMediaChange);
      revertCtx?.();
    };
  }, [reduced]);

  const handleHeroMouseMove = (event: React.MouseEvent<HTMLElement>) => {
    if (reduced || lowEnd) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(nx * 28);
    mouseY.set(ny * 22);
    mouseXOpposite.set(-nx * 22);
  };

  const heroWords = ["Share", "real", "moments,", "minus", "the", "noise."];

  return (
    <div className="landing-root">
      {/* Native CSS scroll-driven progress bar when supported */}
      <div className="landing-scroll-progress" aria-hidden="true" />

      <header className={`landing-nav ${isScrolled ? "is-scrolled" : ""}`}>
        <div className="landing-container landing-nav-inner">
          <Link href="/" className="brand" aria-label="Orbit home">
            <span className="brand-mark"><span /></span>
            <span>orbit<span className="brand-period">.</span></span>
          </Link>

          <nav className="landing-nav-links" aria-label="Landing sections">
            <a href="#tour">Walkthrough</a>
            <a href="#features">Features</a>
            <a href="#workflows">Workflows</a>
          </nav>

          <div className="landing-nav-actions">
            <div className="landing-theme-pills" role="group" aria-label="Theme preference">
              {(
                [
                  { id: "light", label: "Light", icon: Sun },
                  { id: "dark", label: "Dark", icon: Moon },
                  { id: "system", label: "Auto", icon: Monitor }
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  className={`landing-theme-pill ${themeMode === id ? "is-active" : ""}`}
                  onClick={() => {
                    setSelectedTheme(id);
                    applyThemeChoice(id);
                  }}
                  aria-label={`Switch theme to ${label}`}
                  title={label}
                >
                  <Icon size={13} strokeWidth={1.85} />
                </button>
              ))}
            </div>
            <Link href="/login" className="ui-btn ui-btn--ghost ui-btn--sm">
              Log in
            </Link>
            <Link href="/login?mode=signup" className="ui-btn ui-btn--primary ui-btn--sm">
              Sign up
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* 1. HERO SECTION */}
        <section className="landing-hero" onMouseMove={handleHeroMouseMove}>
          <div className={`landing-hero-mesh ${reduced || lowEnd ? "is-static" : ""}`} aria-hidden="true" />
          <DynamicBackground />
          {!reduced && !lowEnd && (
            <>
              <motion.div
                className="landing-hero-blob is-one"
                style={{ x: blobX, y: blobY }}
                aria-hidden="true"
              />
              <motion.div
                className="landing-hero-blob is-two"
                style={{ x: blobXOpposite, y: blobY }}
                aria-hidden="true"
              />
            </>
          )}

          <div className="landing-container landing-hero-grid">
            <div className="landing-hero-copy">
              <div className="landing-eyebrow-pill">
                <Sparkles size={13} strokeWidth={2} />
                <span>Private circles, reels &amp; realtime chat</span>
              </div>

              <h1 className="landing-hero-title">
                {heroWords.map((word, index) => (
                  <span key={`${word}-${index}`} className="landing-word-mask">
                    {reduced ? (
                      <span className="landing-word-inner">{word}&nbsp;</span>
                    ) : (
                      <motion.span
                        className="landing-word-inner"
                        initial={{ y: "105%", opacity: 0 }}
                        animate={{ y: "0%", opacity: 1 }}
                        transition={{
                          duration: 0.45,
                          delay: 0.05 * index,
                          ease: [0.22, 1, 0.36, 1]
                        }}
                      >
                        {word}&nbsp;
                      </motion.span>
                    )}
                  </span>
                ))}
              </h1>

              <p className="landing-hero-sub">
                Orbit brings stories, vertical reels, curated discovery, and direct messages
                into one calm workspace—with full privacy controls and adaptive light &amp; dark design.
              </p>

              <div className="landing-hero-ctas">
                <Link href="/login?mode=signup" className="ui-btn ui-btn--primary ui-btn--lg">
                  Get started free <ArrowRight size={15} strokeWidth={2} />
                </Link>
                <Link href="/login" className="ui-btn ui-btn--secondary ui-btn--lg">
                  Log in to Orbit
                </Link>
              </div>

              <div className="landing-hero-trust">
                <span><Lock size={13} strokeWidth={2} /> Row-level database security</span>
                <span><Command size={13} strokeWidth={2} /> ⌘K keyboard navigation</span>
              </div>
            </div>

            <div className="landing-hero-stage">
              <Parallax offset={-18}>
                <LandingPhonePreview step="feed" />
              </Parallax>
            </div>
          </div>
        </section>

        {/* 2. COMMUNITY COUNTERS + PARALLAX DEPTH BAND */}
        <section className="landing-stats-band">
          <Parallax offset={22} className="landing-parallax-orb is-left" aria-hidden="true">
            <span />
          </Parallax>
          <Parallax offset={-26} className="landing-parallax-orb is-right" aria-hidden="true">
            <span />
          </Parallax>

          <div className="landing-container landing-stats-grid">
            <Reveal delay={0} className="landing-stat-card">
              <small>Community members</small>
              <strong><CountUp end={stats.users} suffix="+" /></strong>
              <span>Creators, photographers &amp; close circles</span>
            </Reveal>
            <Reveal delay={0.07} className="landing-stat-card">
              <small>Moments published</small>
              <strong><CountUp end={stats.posts} suffix="+" /></strong>
              <span>Posts, studio notes &amp; saved archives</span>
            </Reveal>
            <Reveal delay={0.14} className="landing-stat-card">
              <small>Vertical reels shared</small>
              <strong><CountUp end={stats.reels} suffix="+" /></strong>
              <span>24fps clips with realtime thread replies</span>
            </Reveal>
          </div>
        </section>

        {/* 3. PINNED SCROLLYTELLING WALKTHROUGH */}
        <section id="tour" className="landing-tour-section">
          <div className="landing-container">
            <Reveal className="landing-section-head">
              <span className="ui-eyebrow">Interactive Tour</span>
              <h2>Five spaces designed to move together.</h2>
              <p>
                Scroll through Orbit’s core views. Every surface shares one calm visual grammar
                and zero duplicated clutter.
              </p>
            </Reveal>

            <PinnedSection stepCount={LANDING_TOUR_STEPS.length} className="landing-pinned-stage">
              {({ activeStep, progress, selectStep }) => {
                const current = LANDING_TOUR_STEPS[activeStep] || LANDING_TOUR_STEPS[0];
                return (
                  <div className="landing-pinned-grid">
                    <div className="landing-pinned-left">
                      <div className="landing-pinned-progress-track" aria-hidden="true">
                        <div
                          className="landing-pinned-progress-fill"
                          style={{
                            transform: `scaleX(${Math.max(0.08, progress)})`
                          }}
                        />
                      </div>

                      <div className="landing-step-pills" role="tablist" aria-label="Product walkthrough steps">
                        {LANDING_TOUR_STEPS.map((step, index) => (
                          <button
                            key={step.id}
                            type="button"
                            role="tab"
                            aria-selected={index === activeStep}
                            className={`landing-step-pill ${index === activeStep ? "is-active" : ""}`}
                            onClick={() => selectStep(index)}
                          >
                            {step.badge}
                          </button>
                        ))}
                      </div>

                      <div className="landing-pinned-copy-box">
                        {reduced ? (
                          <div>
                            <span className="landing-step-badge">{current.badge}</span>
                            <h3>{current.title}</h3>
                            <p>{current.description}</p>
                            <small className="landing-step-highlight">{current.highlight}</small>
                          </div>
                        ) : (
                          <motion.div
                            key={current.id}
                            initial={{ opacity: 0.2, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                          >
                            <span className="landing-step-badge">{current.badge}</span>
                            <h3>{current.title}</h3>
                            <p>{current.description}</p>
                            <small className="landing-step-highlight">{current.highlight}</small>
                          </motion.div>
                        )}
                      </div>
                    </div>

                    <div className="landing-pinned-right">
                      <LandingPhonePreview step={current.id} />
                    </div>
                  </div>
                );
              }}
            </PinnedSection>
          </div>
        </section>

        {/* 4. FEATURE CARDS GRID (Staggered Reveal) */}
        <section id="features" className="landing-features-section">
          <div className="landing-container">
            <Reveal className="landing-section-head">
              <span className="ui-eyebrow">Built for Everyday Depth</span>
              <h2>Modern social features without the bloat.</h2>
              <p>
                Real media storage, private accounts, live search, GIPHY replies, and responsive
                design baked into every route.
              </p>
            </Reveal>

            <StaggerGrid className="landing-features-grid" stagger={0.07}>
              {FEATURES.map(({ icon: Icon, title, description }) => (
                <StaggerItem key={title} className="landing-feature-card">
                  <span className="landing-feature-icon">
                    <Icon size={19} strokeWidth={1.85} />
                  </span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </StaggerItem>
              ))}
            </StaggerGrid>
          </div>
        </section>

        {/* 5. HORIZONTAL SCROLL SHOWCASE DRIVEN BY VERTICAL SCROLL */}
        <section id="workflows" ref={hSectionRef} className="landing-hscroll-section">
          <div className="landing-container landing-hscroll-head">
            <div>
              <span className="ui-eyebrow">Horizontal Workflow Strip</span>
              <h2>Every interaction crafted down to the millisecond.</h2>
            </div>
            <div className="landing-hscroll-meter" aria-hidden="true">
              <span>Scroll track</span>
              <div>
                <i style={{ transform: `scaleX(${Math.max(0.06, hProgress)})` }} />
              </div>
            </div>
          </div>

          <div className="landing-hscroll-viewport">
            <div ref={hTrackRef} className="landing-hscroll-track">
              {WORKFLOW_CARDS.map((card) => (
                <article key={card.tag} className="landing-hscroll-card">
                  <div className="landing-hscroll-card-top">
                    <span>{card.tag}</span>
                    <b>{card.metric}</b>
                  </div>
                  <h3>{card.title}</h3>
                  <p>{card.copy}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 6. FINAL CALL-TO-ACTION */}
        <section className="landing-cta-section">
          <div className="landing-container">
            <Reveal className="landing-cta-card">
              <span className="ui-eyebrow">Join Orbit</span>
              <h2>Ready for a calmer corner of the internet?</h2>
              <p>
                Create your profile in seconds, share posts, reels, and 24-hour stories,
                and keep full control over who reaches you.
              </p>

              <div className="landing-cta-actions">
                <MagneticButton href="/login?mode=signup" className="ui-btn ui-btn--primary ui-btn--lg">
                  Sign up free <ArrowRight size={15} strokeWidth={2} />
                </MagneticButton>
                <Link href="/login" className="ui-btn ui-btn--secondary ui-btn--lg">
                  Log in
                </Link>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-container landing-footer-inner">
          <span>© 2026 Orbit Social</span>
          <div>
            <a href="#tour">Walkthrough</a>
            <a href="#features">Features</a>
            <Link href="/login">Log in</Link>
            <Link href="/login?mode=signup">Sign up</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
