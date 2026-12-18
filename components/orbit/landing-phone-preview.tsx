"use client";

import { motion } from "framer-motion";
import {
  Bookmark,
  Compass,
  Film,
  Heart,
  Home,
  MessageCircle,
  Play,
  Send,
  Sparkles,
  UserCheck
} from "lucide-react";
import { usePrefersReducedMotion } from "@/lib/motion/use-scroll-direction";

export type TourStepId = "feed" | "reels" | "stories" | "chat" | "explore";

export interface TourStep {
  id: TourStepId;
  badge: string;
  title: string;
  description: string;
  highlight: string;
}

export const LANDING_TOUR_STEPS: TourStep[] = [
  {
    id: "feed",
    badge: "01 / Feed",
    title: "Calm, chronological circles without algorithmic noise.",
    description:
      "Follow photographers, designers, and close friends in a clean editorial stream with stories on top, image/video/feeling posts, and instant saves.",
    highlight: "Double-tap to appreciate · Optimistic likes & saves"
  },
  {
    id: "reels",
    badge: "02 / Reels",
    title: "Vertical reels tuned for creators, not endless dopamine loops.",
    description:
      "Fullscreen vertical playback with mute memory, quick creator follows, live comment sheets, and one-tap multi-person sharing.",
    highlight: "Autoplay in view · Comments sheet · Mute memory"
  },
  {
    id: "stories",
    badge: "03 / Stories",
    title: "24-hour moments with real conversations attached.",
    description:
      "Segmented timers, tap or hold controls, audience scopes including Close Friends, and inline emoji or GIF replies straight to DMs.",
    highlight: "20s auto-advance · Close friends lock · GIF reply bar"
  },
  {
    id: "chat",
    badge: "04 / Chat",
    title: "Messaging built for sharing posts, reels, and real threads.",
    description:
      "Two-pane inbox on desktop, single-pane on mobile, realtime typing states, clickable shared post previews, and hidden-word filtering.",
    highlight: "Realtime bubbles · Shared post cards · GIPHY ready"
  },
  {
    id: "explore",
    badge: "05 / Explore",
    title: "Discover new voices across people, tags, and trending reels.",
    description:
      "Switch smoothly across curated For You, Reels, People, and Hashtags views—or hit Ctrl/Cmd+K anywhere to jump straight there.",
    highlight: "Live search dropdown · ⌘K command palette · Topic tags"
  }
];

function FeedMock() {
  return (
    <div className="phone-screen-stack">
      <div className="phone-stories-strip" aria-hidden="true">
        {["You", "Maya", "Leo", "Aria", "Noah"].map((name, idx) => (
          <div key={name} className="phone-story-dot">
            <span className={`phone-story-ring ${idx === 0 ? "is-own" : ""}`}>
              <span className="phone-story-core">{name[0]}</span>
            </span>
            <small>{name}</small>
          </div>
        ))}
      </div>

      <div className="phone-post-card">
        <div className="phone-post-head">
          <span className="phone-mini-avatar">M</span>
          <div>
            <b>Maya Chen</b>
            <small>@mayachen · 12m</small>
          </div>
          <span className="phone-pill">#photography</span>
        </div>
        <p className="phone-post-copy">
          Golden hour study on architectural geometry and quiet courtyard light.
        </p>
        <div className="phone-post-visual">
          <Sparkles size={20} strokeWidth={1.75} />
          <span>4K Studio Frame</span>
        </div>
        <div className="phone-post-actions">
          <span className="is-liked">
            <Heart size={13} strokeWidth={2} fill="currentColor" /> 148
          </span>
          <span>
            <MessageCircle size={13} strokeWidth={1.9} /> 19
          </span>
          <span>
            <Send size={13} strokeWidth={1.9} />
          </span>
          <span className="is-saved">
            <Bookmark size={13} strokeWidth={1.9} />
          </span>
        </div>
      </div>
    </div>
  );
}

function ReelsMock() {
  return (
    <div className="phone-reel-canvas">
      <div className="phone-reel-badge">
        <Film size={13} strokeWidth={2} /> Orbit Reels
      </div>
      <div className="phone-reel-center">
        <span className="phone-play-orb">
          <Play size={18} strokeWidth={2} fill="currentColor" />
        </span>
        <b>Kyoto in 24fps</b>
        <small>Shot by @kenji · Original sound</small>
      </div>
      <div className="phone-reel-rail">
        <span><Heart size={15} strokeWidth={2} /></span>
        <span><MessageCircle size={15} strokeWidth={2} /></span>
        <span><Send size={15} strokeWidth={2} /></span>
        <span><Bookmark size={15} strokeWidth={2} /></span>
      </div>
      <div className="phone-reel-progress">
        <span />
      </div>
    </div>
  );
}

function StoriesMock() {
  return (
    <div className="phone-story-canvas">
      <div className="phone-story-bars">
        <span className="is-done" />
        <span className="is-active" />
        <span />
      </div>
      <div className="phone-story-author">
        <span className="phone-mini-avatar">A</span>
        <div>
          <b>Aria Brooks</b>
          <small>Close Friends · 2h ago</small>
        </div>
      </div>
      <div className="phone-story-center">
        <Sparkles size={22} strokeWidth={1.75} />
        <b>Morning studio reset</b>
        <small>20s ephemeral story · Tap or hold</small>
      </div>
      <div className="phone-story-reply">
        <span>Reply with emoji or GIF...</span>
        <Send size={13} strokeWidth={2} />
      </div>
    </div>
  );
}

function ChatMock() {
  return (
    <div className="phone-chat-canvas">
      <div className="phone-chat-head">
        <span className="phone-mini-avatar">L</span>
        <div>
          <b>Leo Park</b>
          <small>Active now</small>
        </div>
      </div>
      <div className="phone-chat-thread">
        <div className="phone-bubble them">
          Sent you the weekend architecture thread!
        </div>
        <div className="phone-shared-preview">
          <small>Shared post · @mayachen</small>
          <b>Courtyard light &amp; warm brutalism</b>
        </div>
        <div className="phone-bubble mine">
          Love the framing — saving this to studio board.
        </div>
      </div>
      <div className="phone-chat-composer">
        <span>Message · GIF · Emoji</span>
        <Send size={13} strokeWidth={2} />
      </div>
    </div>
  );
}

function ExploreMock() {
  return (
    <div className="phone-explore-canvas">
      <div className="phone-explore-tabs">
        <span className="is-active">For you</span>
        <span>Reels</span>
        <span>People</span>
        <span>Tags</span>
      </div>
      <div className="phone-explore-grid">
        <div className="phone-explore-tile is-tall">
          <Compass size={16} strokeWidth={1.85} />
          <b>#designsystems</b>
        </div>
        <div className="phone-explore-tile">
          <Film size={15} strokeWidth={1.85} />
          <b>Short reels</b>
        </div>
        <div className="phone-explore-tile">
          <UserCheck size={15} strokeWidth={1.85} />
          <b>Creators</b>
        </div>
      </div>
      <div className="phone-explore-note">
        Press ⌘K anywhere to jump to people, hashtags, or settings
      </div>
    </div>
  );
}

export function LandingPhonePreview({
  step = "feed",
  compact = false
}: {
  step?: TourStepId;
  compact?: boolean;
}) {
  const reduced = usePrefersReducedMotion();

  return (
    <div className={`landing-phone ${compact ? "is-compact" : ""}`}>
      <div className="landing-phone-notch" aria-hidden="true" />
      <div className="landing-phone-topbar">
        <span className="landing-phone-brand">orbit.</span>
        <span className="landing-phone-status">Live Preview</span>
      </div>

      <div className="landing-phone-viewport">
        {reduced ? (
          <div>
            {step === "feed" && <FeedMock />}
            {step === "reels" && <ReelsMock />}
            {step === "stories" && <StoriesMock />}
            {step === "chat" && <ChatMock />}
            {step === "explore" && <ExploreMock />}
          </div>
        ) : (
          <motion.div
            key={step}
            initial={{ opacity: 0.2, y: 10, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            {step === "feed" && <FeedMock />}
            {step === "reels" && <ReelsMock />}
            {step === "stories" && <StoriesMock />}
            {step === "chat" && <ChatMock />}
            {step === "explore" && <ExploreMock />}
          </motion.div>
        )}
      </div>

      <div className="landing-phone-tabbar" aria-hidden="true">
        <span className={step === "feed" ? "is-active" : ""}><Home size={14} strokeWidth={1.9} /></span>
        <span className={step === "explore" ? "is-active" : ""}><Compass size={14} strokeWidth={1.9} /></span>
        <span className={step === "reels" ? "is-active" : ""}><Film size={14} strokeWidth={1.9} /></span>
        <span className={step === "chat" ? "is-active" : ""}><MessageCircle size={14} strokeWidth={1.9} /></span>
      </div>
    </div>
  );
}
