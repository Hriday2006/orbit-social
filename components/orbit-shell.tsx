"use client";

import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Bell,
  Bookmark,
  Check,
  Clapperboard,
  Compass,
  Copy,
  Flag,
  Hash,
  Home,
  Image as ImageIcon,
  LogOut,
  Menu,
  MessageCircle,
  Monitor,
  Moon,
  PenSquare,
  Plus,
  PlusSquare,
  Search,
  Send,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  User,
  Video,
  X
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { Toast } from "@/components/ui/toast";
import { useOrbit } from "@/lib/orbit/context";
import { groupStoriesByProfile, isSamePerson } from "@/lib/orbit/story-groups";
import {
  ALLOWED_POST_IMAGE_TYPES,
  ALLOWED_POST_VIDEO_TYPES,
  DEFAULT_AVATAR,
  demoPeople,
  formatRelativeTime,
  MAX_POST_MEDIA_BYTES,
  validateAvatarFile,
  type Person,
  type ShareTarget,
  type Story
} from "@/lib/orbit/types";
import { CommandPalette } from "./orbit/command-palette";
import { SmartInput, type GiphyItem } from "./orbit/smart-input";

const ICON_STROKE = 1.85;

function getPageHeaderInfo(pathname: string): { title: string; subtitle: string } {
  if (pathname === "/") return { title: "Home", subtitle: "Moments from the people you follow." };
  if (pathname === "/reels" || pathname.startsWith("/reels/")) return { title: "Reels", subtitle: "Short videos in motion." };
  if (pathname === "/explore") return { title: "Explore", subtitle: "Discover creators, topics, and fresh ideas." };
  if (pathname === "/search") return { title: "Search", subtitle: "People, reels, posts, and hashtags." };
  if (pathname === "/inbox" || pathname.startsWith("/inbox/")) return { title: "Messages", subtitle: "Direct conversations." };
  if (pathname === "/notifications") return { title: "Notifications", subtitle: "Activity across your Orbit." };
  if (pathname === "/saved") return { title: "Saved", subtitle: "Bookmarks you want to keep." };
  if (pathname.startsWith("/settings")) return { title: "Settings", subtitle: "Privacy, safety, and preferences." };
  if (pathname === "/activity") return { title: "Your activity", subtitle: "Likes, posts, and recent searches." };
  if (pathname.startsWith("/post/") || pathname.startsWith("/posts/")) return { title: "Post", subtitle: "Shared moment." };
  if (pathname.startsWith("/profile")) return { title: "Profile", subtitle: "Space and collections." };
  return { title: "Orbit", subtitle: "Your people, your place." };
}

export function OrbitShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    supabaseConfigured,
    authLoading,
    currentUser,
    darkMode,
    setDarkMode,
    userSettings,
    posts,
    reels,
    stories,
    seenStoryIds,
    storyViewer,
    openStoryViewer,
    setStoryViewerIndex,
    closeStoryViewer,
    allStoriesOpen,
    setAllStoriesOpen,
    addStoryModalOpen,
    setAddStoryModalOpen,
    createStory,
    findPeopleOpen,
    setFindPeopleOpen,
    chats,
    notifications,
    suggestedPeople,
    search,
    setSearch,
    setSearchType,
    toast,
    flash,
    storyOpen,
    setStoryOpen,
    editingProfile,
    setEditingProfile,
    profileBusy,
    saveProfile,
    uploadFile,
    setUploadFile,
    publishReel,
    isFollowingUser,
    isFollowRequested,
    followLabel,
    toggleFollow,
    searchPeopleForInbox,
    logOut,
    copyLink,
    replyToStory,
    shareTarget,
    closeShareSheet,
    sendShareToRecipients,
    copyShareTargetLink,
    shareTargetToOtherApps,
    reportModalOpen,
    setReportModalOpen,
    submitProblemReport,
    updateSettings
  } = useOrbit();

  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);
  const createReelInputRef = useRef<HTMLInputElement | null>(null);
  const isSettingsRoute = pathname.startsWith("/settings");

  // Right sidebar live search dropdown (only navigates to /search on Enter)
  const [sidebarQuery, setSidebarQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dropdownPeople, setDropdownPeople] = useState<Person[]>([]);
  const searchWrapRef = useRef<HTMLDivElement | null>(null);

  // Reel upload modal state
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [reelCaption, setReelCaption] = useState("");
  const [reelHashtags, setReelHashtags] = useState("");
  const [unlockDate, setUnlockDate] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadingReel, setUploadingReel] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    if (!moreMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(event.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    const handleEsc = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setMoreMenuOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [moreMenuOpen]);

  useEffect(() => {
    const q = sidebarQuery.trim();
    if (!dropdownOpen || !q) return;
    let active = true;
    const timer = window.setTimeout(() => {
      void searchPeopleForInbox(q).then((res) => {
        if (active) setDropdownPeople(res);
      });
    }, 150);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [dropdownOpen, searchPeopleForInbox, sidebarQuery]);

  const sidebarSuggestions = useMemo(() => {
    const raw = sidebarQuery.trim().toLowerCase().replace(/^[@#]/, "");
    if (!raw) return { people: [] as Person[], hashtags: [] as string[], posts: [] as typeof posts, reels: [] as typeof reels };

    const peoplePool = new Map<string, Person>();
    [currentUser, ...suggestedPeople, ...dropdownPeople].forEach((p) => peoplePool.set(p.handle, p));

    const matchedPeople = Array.from(peoplePool.values())
      .filter((p) => p.name.toLowerCase().includes(raw) || p.handle.toLowerCase().includes(raw))
      .slice(0, 4);

    const allHashtags = Array.from(new Set([...posts.flatMap((p) => p.hashtags || []), ...reels.flatMap((r) => r.hashtags || [])]));
    const matchedTags = allHashtags.filter((tag) => tag.includes(raw)).slice(0, 4);

    const matchedPosts = posts
      .filter((p) => `${p.text} ${p.person.name} ${p.person.handle}`.toLowerCase().includes(raw))
      .slice(0, 3);

    const matchedReels = reels
      .filter((r) => `${r.caption} ${r.person.name} ${r.person.handle}`.toLowerCase().includes(raw))
      .slice(0, 2);

    return { people: matchedPeople, hashtags: matchedTags, posts: matchedPosts, reels: matchedReels };
  }, [currentUser, dropdownPeople, posts, reels, sidebarQuery, suggestedPeople]);

  const handleSidebarSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const q = sidebarQuery.trim();
    setDropdownOpen(false);
    setSearch(q);
    setSearchType(q.startsWith("#") ? "Hashtags" : "All");
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
  };

  const unreadMessages = chats.filter((chat) => chat.unread).length || 0;
  const unreadNotifCount = supabaseConfigured ? notifications.filter((n) => !n.readAt).length : 4;

  const railLinks = useMemo(
    () => [
      { id: "home", label: "Home", href: "/", icon: Home, match: (p: string) => p === "/" },
      { id: "explore", label: "Explore", href: "/explore", icon: Compass, match: (p: string) => p === "/explore" || p === "/search" },
      { id: "reels", label: "Reels", href: "/reels", icon: Clapperboard, match: (p: string) => p === "/reels" || p.startsWith("/reels/") },
      { id: "messages", label: "Messages", href: "/inbox", icon: MessageCircle, badge: unreadMessages || undefined, match: (p: string) => p === "/inbox" || p.startsWith("/inbox/") },
      { id: "notifications", label: "Notifications", href: "/notifications", icon: Bell, badge: unreadNotifCount || undefined, match: (p: string) => p === "/notifications" }
    ],
    [unreadMessages, unreadNotifCount]
  );

  const mobileTabs = useMemo(
    () => [
      { label: "Home", href: "/", icon: Home, match: (p: string) => p === "/" },
      { label: "Explore", href: "/explore", icon: Compass, match: (p: string) => p === "/explore" || p === "/search" },
      { label: "Reels", href: "/reels", icon: Clapperboard, match: (p: string) => p === "/reels" || p.startsWith("/reels/") },
      { label: "Messages", href: "/inbox", icon: MessageCircle, badge: unreadMessages || undefined, match: (p: string) => p === "/inbox" || p.startsWith("/inbox/") },
      { label: "Profile", href: `/profile/${encodeURIComponent(currentUser.handle)}`, icon: User, match: (p: string) => p === "/profile" || p.startsWith("/profile/") }
    ],
    [currentUser.handle, unreadMessages]
  );

  const trendingHashtags = useMemo(() => {
    const counts = new Map<string, number>();
    [...reels.flatMap((reel) => reel.hashtags || []), ...posts.flatMap((post) => post.hashtags || [])].forEach((tag) =>
      counts.set(tag, (counts.get(tag) || 0) + 1)
    );
    return Array.from(counts.entries())
      .sort((left, right) => right[1] - left[1])
      .slice(0, 4);
  }, [posts, reels]);

  const headerInfo = getPageHeaderInfo(pathname);
  const profileActive = pathname === "/profile" || pathname.startsWith("/profile/");

  const selectReelVideo = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["video/mp4", "video/webm", "video/quicktime"].includes(file.type)) {
      flash("Choose an MP4, WebM, or MOV video file.");
      return;
    }
    if (file.size > 100 * 1024 * 1024) {
      flash("Choose a video smaller than 100 MB.");
      return;
    }
    setCreateOpen(false);
    setUploadFile(file);
  };

  const selectReelThumbnail = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type) || file.size > 10 * 1024 * 1024) {
      flash("Choose a JPG, PNG, WebP, or AVIF thumbnail smaller than 10 MB.");
      event.target.value = "";
      return;
    }
    setThumbnailFile(file);
  };

  const handleReelSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!uploadFile) return;
    const hashtags = Array.from(
      new Set(
        reelHashtags
          .split(/[,\s]+/)
          .map((tag) => tag.replace(/^#/, "").toLowerCase())
          .filter((tag) => /^[a-z0-9_]{1,30}$/.test(tag))
      )
    ).slice(0, 20);
    let unlockAt: string | null = null;
    if (unlockDate) {
      const date = new Date(unlockDate);
      if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
        flash("Choose a future date and time for your time-capsule reel.");
        return;
      }
      unlockAt = date.toISOString();
    }
    setUploadingReel(true);
    setUploadProgress(0);
    try {
      const ok = await publishReel({
        file: uploadFile,
        thumbnailFile,
        caption: reelCaption,
        hashtags,
        unlockAt,
        onProgress: setUploadProgress
      });
      if (ok) {
        setThumbnailFile(null);
        setReelCaption("");
        setReelHashtags("");
        setUnlockDate("");
      }
    } finally {
      setUploadingReel(false);
    }
  };

  const setAppearanceMode = (mode: "system" | "light" | "dark") => {
    if (mode === "dark") setDarkMode(true);
    else if (mode === "light") setDarkMode(false);
    else if (typeof window !== "undefined" && window.matchMedia) {
      setDarkMode(window.matchMedia("(prefers-color-scheme: dark)").matches);
    }
    void updateSettings({ appearance: mode });
  };

  if (authLoading) {
    return (
      <MotionConfig reducedMotion={userSettings.reducedMotion ? "always" : "user"}>
        <main className="auth-page">
          <div className="auth-card" role="status" aria-live="polite">
            <div className="auth-brand">
              <span className="brand-mark"><span /></span>
              <span>orbit<span className="brand-period">.</span></span>
            </div>
            <span className="auth-eyebrow">CHECKING SESSION</span>
            <h1>Opening your Orbit...</h1>
            <p className="auth-description">Confirming your sign-in session.</p>
          </div>
        </main>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion={userSettings.reducedMotion ? "always" : "user"}>
      <main className={`app-shell ${isSettingsRoute ? "settings-mode" : ""}`}>
        <aside className="sidebar-rail-slot" aria-label="Primary sidebar">
          <div className="sidebar-rail">
            <Link className="rail-brand" href="/" aria-label="Orbit home">
              <span className="brand-mark"><span /></span>
              <span className="rail-brand-text">orbit<span className="brand-period">.</span></span>
            </Link>

            <nav className="rail-nav" aria-label="Main navigation">
              {railLinks.map(({ id, label, href, icon: Icon, badge, match }) => {
                const active = match(pathname);
                return (
                  <Link
                    key={id}
                    href={href}
                    className={`rail-item ${active ? "is-active" : ""}`}
                    aria-label={label}
                  >
                    <span className="rail-icon-wrap">
                      <Icon size={20} strokeWidth={active ? 2.2 : ICON_STROKE} />
                      {badge ? <span className="rail-dot" aria-hidden="true" /> : null}
                    </span>
                    <span className="rail-label">{label}</span>
                    {badge ? <span className={`rail-badge ${id === "notifications" ? "pink" : ""}`}>{badge}</span> : null}
                  </Link>
                );
              })}

              <button
                type="button"
                className="rail-item"
                onClick={() => setCreateOpen(true)}
                aria-label="Create"
              >
                <span className="rail-icon-wrap">
                  <PlusSquare size={20} strokeWidth={ICON_STROKE} />
                </span>
                <span className="rail-label">Create</span>
              </button>

              <Link
                href={`/profile/${encodeURIComponent(currentUser.handle)}`}
                className={`rail-item ${profileActive ? "is-active" : ""}`}
                aria-label="Profile"
              >
                <span className="rail-icon-wrap">
                  <Avatar className="avatar rail-avatar" src={currentUser.avatar} alt={currentUser.name} />
                </span>
                <span className="rail-label">Profile</span>
              </Link>
            </nav>

            <div className="rail-bottom" ref={moreMenuRef}>
              <AnimatePresence>
                {moreMenuOpen && (
                  <motion.div
                    className="more-menu-popover"
                    role="menu"
                    aria-label="More options"
                    initial={{ opacity: 0, y: 10, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <Link className="more-menu-item" href="/settings" role="menuitem" onClick={() => setMoreMenuOpen(false)}>
                      <SlidersHorizontal size={16} strokeWidth={ICON_STROKE} />
                      <span>Settings</span>
                    </Link>
                    <Link className="more-menu-item" href="/activity" role="menuitem" onClick={() => setMoreMenuOpen(false)}>
                      <Activity size={16} strokeWidth={ICON_STROKE} />
                      <span>Your activity</span>
                    </Link>
                    <Link className="more-menu-item" href="/saved" role="menuitem" onClick={() => setMoreMenuOpen(false)}>
                      <Bookmark size={16} strokeWidth={ICON_STROKE} />
                      <span>Saved</span>
                    </Link>

                    <div className="more-menu-theme">
                      <span className="more-menu-theme-label">
                        {darkMode ? <Moon size={15} strokeWidth={ICON_STROKE} /> : <Sun size={15} strokeWidth={ICON_STROKE} />}
                        <span>Appearance</span>
                      </span>
                      <div className="more-theme-pills" role="group" aria-label="Appearance mode">
                        {(["light", "dark", "system"] as const).map((mode) => (
                          <button
                            type="button"
                            key={mode}
                            className={`more-theme-pill ${userSettings.appearance === mode ? "is-active" : ""}`}
                            onClick={() => setAppearanceMode(mode)}
                          >
                            {mode === "system" ? <Monitor size={12} strokeWidth={ICON_STROKE} /> : mode === "dark" ? <Moon size={12} strokeWidth={ICON_STROKE} /> : <Sun size={12} strokeWidth={ICON_STROKE} />}
                            <span>{mode[0].toUpperCase() + mode.slice(1)}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      className="more-menu-item"
                      role="menuitem"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        setReportModalOpen(true);
                      }}
                    >
                      <Flag size={16} strokeWidth={ICON_STROKE} />
                      <span>Report a problem</span>
                    </button>

                    <div className="more-menu-divider" />

                    <button
                      type="button"
                      className="more-menu-item danger"
                      role="menuitem"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        void logOut();
                      }}
                    >
                      <LogOut size={16} strokeWidth={ICON_STROKE} />
                      <span>Log out</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="button"
                className={`rail-item ${moreMenuOpen ? "is-active" : ""}`}
                aria-haspopup="menu"
                aria-expanded={moreMenuOpen}
                onClick={() => setMoreMenuOpen((open) => !open)}
              >
                <span className="rail-icon-wrap">
                  <Menu size={20} strokeWidth={moreMenuOpen ? 2.2 : ICON_STROKE} />
                </span>
                <span className="rail-label">More</span>
              </button>
            </div>
          </div>
        </aside>

        <section className="center-column">
          <header className={`mobile-header ${mobileSearchOpen ? "search-open" : ""}`}>
            {mobileSearchOpen ? (
              <form
                className="mobile-search-box"
                onSubmit={(event) => {
                  event.preventDefault();
                  setMobileSearchOpen(false);
                  router.push(search.trim() ? `/search?q=${encodeURIComponent(search.trim())}` : "/search");
                }}
              >
                <Search size={17} strokeWidth={ICON_STROKE} />
                <input
                  id="mobile-search-input"
                  name="q"
                  autoFocus
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search and press Enter..."
                  aria-label="Search people, accounts, reels, and posts"
                />
              </form>
            ) : (
              <Link className="brand" href="/">
                <span className="brand-mark"><span /></span>
                <span>orbit<span className="brand-period">.</span></span>
              </Link>
            )}

            <div className="mobile-header-actions">
              {!mobileSearchOpen && (
                <Link className="ui-icon-btn mobile-notif-btn" href="/notifications" aria-label="Notifications">
                  <Bell size={19} strokeWidth={ICON_STROKE} />
                  {unreadNotifCount > 0 && <span className="mobile-notif-dot" aria-hidden="true" />}
                </Link>
              )}
              <button
                type="button"
                className="ui-icon-btn"
                onClick={() => {
                  if (mobileSearchOpen) {
                    setMobileSearchOpen(false);
                    setSearch("");
                  } else {
                    setMobileSearchOpen(true);
                  }
                }}
                aria-label={mobileSearchOpen ? "Close search" : "Search"}
              >
                {mobileSearchOpen ? <X size={19} strokeWidth={ICON_STROKE} /> : <Search size={19} strokeWidth={ICON_STROKE} />}
              </button>
            </div>
          </header>

          <header className="page-header">
            <div className="page-header-copy">
              <h1>{headerInfo.title}</h1>
              <p>{headerInfo.subtitle}</p>
            </div>
            <button
              type="button"
              className="cmdk-trigger-pill"
              onClick={() => setCommandOpen(true)}
              aria-label="Open command palette"
            >
              <Search size={14} strokeWidth={ICON_STROKE} />
              <span>Quick jump</span>
              <kbd>⌘K</kbd>
            </button>
          </header>

          <motion.div
            key={pathname.split("/").slice(0, 2).join("/") || "/"}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </section>

        {!isSettingsRoute && (
          <aside className="right-column">
            <div className="sidebar-search-wrap" ref={searchWrapRef}>
              <form className="search-box" onSubmit={handleSidebarSearchSubmit}>
                <Search size={16} strokeWidth={ICON_STROKE} />
                <input
                  id="search-input"
                  name="q"
                  value={sidebarQuery}
                  onFocus={() => setDropdownOpen(true)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") setDropdownOpen(false);
                  }}
                  onChange={(event) => {
                    setSidebarQuery(event.target.value);
                    setDropdownOpen(true);
                  }}
                  placeholder="Search people, reels, posts..."
                  aria-label="Search suggestions"
                  autoComplete="off"
                />
                {sidebarQuery ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSidebarQuery("");
                      setDropdownOpen(false);
                    }}
                    aria-label="Clear search"
                  >
                    <X size={15} strokeWidth={ICON_STROKE} />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="search-kbd-btn"
                    onClick={() => setCommandOpen(true)}
                    title="Open command palette (Ctrl+K)"
                    aria-label="Open command palette"
                  >
                    <kbd>⌘K</kbd>
                  </button>
                )}
              </form>

              {dropdownOpen && sidebarQuery.trim().length > 0 && (
                <div className="sidebar-search-dropdown card" role="listbox" aria-label="Search suggestions">
                  {sidebarSuggestions.people.length > 0 && (
                    <div className="dropdown-group">
                      <span className="dropdown-group-label">People</span>
                      {sidebarSuggestions.people.map((person) => (
                        <Link
                          key={person.handle}
                          className="dropdown-item"
                          href={`/profile/${encodeURIComponent(person.handle)}`}
                          onClick={() => setDropdownOpen(false)}
                        >
                          <Avatar className="avatar tiny-avatar" src={person.avatar} alt={person.name} />
                          <span className="dropdown-item-copy">
                            <b>{person.name}</b>
                            <small>@{person.handle}</small>
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {sidebarSuggestions.hashtags.length > 0 && (
                    <div className="dropdown-group">
                      <span className="dropdown-group-label">Hashtags</span>
                      {sidebarSuggestions.hashtags.map((tag) => (
                        <Link
                          key={tag}
                          className="dropdown-item"
                          href={`/search?q=${encodeURIComponent(`#${tag}`)}&type=Hashtags`}
                          onClick={() => {
                            setSearch(`#${tag}`);
                            setSearchType("Hashtags");
                            setDropdownOpen(false);
                          }}
                        >
                          <span className="dropdown-tag-badge"><Hash size={13} strokeWidth={2} /></span>
                          <span className="dropdown-item-copy">
                            <b>#{tag}</b>
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {sidebarSuggestions.posts.length > 0 && (
                    <div className="dropdown-group">
                      <span className="dropdown-group-label">Posts</span>
                      {sidebarSuggestions.posts.map((post) => (
                        <Link
                          key={post.id}
                          className="dropdown-item"
                          href={`/post/${encodeURIComponent(post.id)}`}
                          onClick={() => setDropdownOpen(false)}
                        >
                          <Avatar className="avatar tiny-avatar" src={post.person.avatar} alt={post.person.name} />
                          <span className="dropdown-item-copy">
                            <b>{post.person.name}</b>
                            <small>{post.text}</small>
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {sidebarSuggestions.reels.length > 0 && (
                    <div className="dropdown-group">
                      <span className="dropdown-group-label">Reels</span>
                      {sidebarSuggestions.reels.map((reel) => (
                        <Link
                          key={reel.id}
                          className="dropdown-item"
                          href={`/reels/${encodeURIComponent(reel.id)}`}
                          onClick={() => setDropdownOpen(false)}
                        >
                          <Video size={15} strokeWidth={ICON_STROKE} />
                          <span className="dropdown-item-copy">
                            <b>{reel.person.name}</b>
                            <small>{reel.caption || "Watch reel"}</small>
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {!sidebarSuggestions.people.length &&
                    !sidebarSuggestions.hashtags.length &&
                    !sidebarSuggestions.posts.length &&
                    !sidebarSuggestions.reels.length && (
                      <p className="dropdown-empty">No quick matches — press Enter to search all of Orbit.</p>
                    )}

                  <Link
                    className="dropdown-all-link"
                    href={`/search?q=${encodeURIComponent(sidebarQuery.trim())}`}
                    onClick={() => {
                      setSearch(sidebarQuery.trim());
                      setDropdownOpen(false);
                    }}
                  >
                    <span>Search all for “{sidebarQuery.trim()}”</span>
                    <kbd>Enter</kbd>
                  </Link>
                </div>
              )}
            </div>

            <section className="right-section">
              <div className="section-heading">
                <span>People to know</span>
                <button type="button" onClick={() => setFindPeopleOpen(true)}>
                  See all <ArrowRight size={13} strokeWidth={ICON_STROKE} />
                </button>
              </div>
              <div className="suggestion-card card">
                {(supabaseConfigured ? suggestedPeople : demoPeople).slice(0, 4).map((person) => (
                  <div className="suggestion" key={person.handle}>
                    <Link className="suggestion-person-link" href={`/profile/${encodeURIComponent(person.handle)}`}>
                      <Avatar src={person.avatar} alt={person.name} />
                      <span className="suggestion-copy">
                        <b>{person.name}</b>
                        <small>@{person.handle}</small>
                      </span>
                    </Link>
                    {person.id !== currentUser.id && (
                      <button
                        type="button"
                        className={`follow-button ${isFollowingUser(person.handle) ? "following" : isFollowRequested(person.handle) ? "requested" : ""}`}
                        onClick={() => void toggleFollow(person.handle, person)}
                        aria-label={`${followLabel(person.handle)} ${person.name}`}
                      >
                        {isFollowingUser(person.handle) || isFollowRequested(person.handle) ? <Check size={14} strokeWidth={2.1} /> : <Plus size={14} strokeWidth={2.1} />}
                      </button>
                    )}
                  </div>
                ))}
                {(supabaseConfigured ? suggestedPeople : demoPeople).length === 0 && (
                  <p className="suggestion-empty">No suggestions right now.</p>
                )}
              </div>
            </section>

            <section className="right-section">
              <div className="section-heading">
                <span>Trending</span>
                <Link className="section-link" href="/explore">Explore</Link>
              </div>
              <div className="trends-card card">
                {(supabaseConfigured
                  ? trendingHashtags.map(([tag, count]) => [tag, `${count} posts & reels`])
                  : [
                      ["softlife", "2.4k talking"],
                      ["weekendwandering", "1.8k talking"],
                      ["currentlyreading", "986 talking"]
                    ]
                ).map(([title, caption], index) => {
                  const cleanTag = String(title).replace(/^#/, "");
                  return (
                    <Link
                      className="trend"
                      key={cleanTag}
                      href={`/search?q=${encodeURIComponent(`#${cleanTag}`)}&type=Hashtags`}
                      onClick={() => {
                        setSearch(`#${cleanTag}`);
                        setSearchType("Hashtags");
                      }}
                    >
                      <span className={`trend-symbol trend-${index % 3}`}><Hash size={14} strokeWidth={2} /></span>
                      <span><b>#{cleanTag}</b><small>{caption}</small></span>
                    </Link>
                  );
                })}
                {supabaseConfigured && !trendingHashtags.length && (
                  <p className="suggestion-empty">Hashtags from new posts and reels will appear here.</p>
                )}
              </div>
            </section>

            <section className="invite-card">
              <small>INVITE FRIENDS</small>
              <h3>Share your corner of Orbit.</h3>
              <Button size="sm" onClick={() => copyLink()}>
                Copy invite link <ArrowRight size={13} strokeWidth={ICON_STROKE} />
              </Button>
            </section>

            <footer className="right-footer">
              <Link href="/settings/help">Help</Link>
              <span>·</span>
              <Link href="/settings/privacy">Privacy</Link>
              <span>·</span>
              <span>© 2026 Orbit</span>
            </footer>
          </aside>
        )}

        <button
          type="button"
          className="mobile-fab-create"
          onClick={() => setCreateOpen(true)}
          aria-label="Create post, story, or reel"
        >
          <Plus size={22} strokeWidth={2.2} />
        </button>

        <nav className="mobile-nav" aria-label="Mobile navigation">
          {mobileTabs.map(({ label, href, icon: Icon, badge, match }) => {
            const active = match(pathname);
            return (
              <Link
                key={label}
                href={href}
                className={active ? "active" : ""}
                aria-label={label}
                data-has-badge={badge ? "true" : undefined}
              >
                <Icon size={20} strokeWidth={active ? 2.2 : ICON_STROKE} />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <input
          ref={createReelInputRef}
          type="file"
          className="visually-hidden-input"
          accept="video/mp4,video/webm,video/quicktime"
          onChange={selectReelVideo}
        />

        <CommandPalette
          open={commandOpen}
          onClose={() => setCommandOpen(false)}
          onOpenCreate={() => setCreateOpen(true)}
        />

        <Sheet
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          eyebrow="STUDIO"
          title="Create something new"
          size="sm"
        >
          <div className="create-sheet-options">
            <button
              type="button"
              className="create-option-card"
              onClick={() => {
                setCreateOpen(false);
                if (pathname !== "/") router.push("/");
                else window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              <span className="create-option-icon"><PenSquare size={19} strokeWidth={ICON_STROKE} /></span>
              <span>
                <b>New post</b>
                <small>Write an update, attach a photo, video, GIF, or feeling</small>
              </span>
              <ArrowRight size={15} strokeWidth={ICON_STROKE} />
            </button>

            <button
              type="button"
              className="create-option-card"
              onClick={() => {
                setCreateOpen(false);
                setAddStoryModalOpen(true);
              }}
            >
              <span className="create-option-icon"><Sparkles size={19} strokeWidth={ICON_STROKE} /></span>
              <span>
                <b>Add 24-hour story</b>
                <small>Share a photo or short clip to your story ring</small>
              </span>
              <ArrowRight size={15} strokeWidth={ICON_STROKE} />
            </button>

            <button
              type="button"
              className="create-option-card"
              onClick={() => createReelInputRef.current?.click()}
            >
              <span className="create-option-icon"><Clapperboard size={19} strokeWidth={ICON_STROKE} /></span>
              <span>
                <b>Upload a reel</b>
                <small>Vertical short-form video up to 100 MB</small>
              </span>
              <ArrowRight size={15} strokeWidth={ICON_STROKE} />
            </button>
          </div>
        </Sheet>

        {editingProfile && (
          <EditProfileModal
            key={`${currentUser.handle}:${currentUser.avatar}`}
            currentUser={currentUser}
            supabaseConfigured={supabaseConfigured}
            profileBusy={profileBusy}
            flash={flash}
            onClose={() => setEditingProfile(false)}
            onSave={async (draft) => {
              const ok = await saveProfile(draft);
              if (ok && draft.handle.trim().toLowerCase() !== currentUser.handle && pathname.startsWith(`/profile/${currentUser.handle}`)) {
                router.replace(`/profile/${encodeURIComponent(draft.handle.trim().replace(/^@/, "").toLowerCase())}`);
              }
            }}
          />
        )}

        <AddStoryModal
          open={addStoryModalOpen}
          onClose={() => setAddStoryModalOpen(false)}
          onPublish={createStory}
          flash={flash}
        />

        <AllStoriesModal
          open={allStoriesOpen}
          stories={stories}
          currentUser={currentUser}
          seenStoryIds={seenStoryIds}
          onClose={() => setAllStoriesOpen(false)}
          onOpenGroup={(groupStories, startIndex) => {
            setAllStoriesOpen(false);
            openStoryViewer(groupStories, startIndex);
          }}
          onAddStory={() => {
            setAllStoriesOpen(false);
            setAddStoryModalOpen(true);
          }}
        />

        {storyViewer && (() => {
          const { allGroups } = groupStoriesByProfile(stories, seenStoryIds, currentUser);
          const activeOwner = storyViewer.stories[storyViewer.index]?.person;
          const currentGroupIdx = activeOwner
            ? allGroups.findIndex((group) => isSamePerson(group.person, activeOwner))
            : -1;
          const canGoPrev = storyViewer.index > 0 || currentGroupIdx > 0;
          return (
            <StoryViewerModal
              viewer={storyViewer}
              currentUser={currentUser}
              canGoPrev={canGoPrev}
              onReply={(person, text, mediaUrl, storyCaption) => replyToStory(person, text, mediaUrl, storyCaption)}
              onNext={() => {
                if (storyViewer.index + 1 < storyViewer.stories.length) {
                  setStoryViewerIndex(storyViewer.index + 1);
                  return;
                }
                const nextGroup = currentGroupIdx >= 0 ? allGroups[currentGroupIdx + 1] : undefined;
                if (nextGroup) {
                  openStoryViewer(nextGroup.stories, nextGroup.firstUnseenIndex);
                } else {
                  closeStoryViewer();
                }
              }}
              onPrev={() => {
                if (storyViewer.index > 0) {
                  setStoryViewerIndex(storyViewer.index - 1);
                  return;
                }
                const prevGroup = currentGroupIdx > 0 ? allGroups[currentGroupIdx - 1] : undefined;
                if (prevGroup) {
                  openStoryViewer(prevGroup.stories, prevGroup.stories.length - 1);
                }
              }}
              onClose={closeStoryViewer}
            />
          );
        })()}

        <FindPeopleModal
          open={findPeopleOpen}
          currentUser={currentUser}
          initialPeople={supabaseConfigured ? suggestedPeople : demoPeople}
          searchPeople={searchPeopleForInbox}
          isFollowingUser={isFollowingUser}
          isFollowRequested={isFollowRequested}
          followLabel={followLabel}
          onToggleFollow={toggleFollow}
          onClose={() => setFindPeopleOpen(false)}
        />

        {shareTarget && (
          <ShareBottomSheet
            key={`${shareTarget.kind}-${shareTarget.kind === "post" ? shareTarget.post.id : shareTarget.reel.id}`}
            target={shareTarget}
            currentUser={currentUser}
            chats={chats}
            fallbackPeople={supabaseConfigured ? suggestedPeople : demoPeople}
            searchPeople={searchPeopleForInbox}
            onSend={sendShareToRecipients}
            onCopyLink={() => {
              copyShareTargetLink(shareTarget);
              closeShareSheet();
            }}
            onNativeShare={() => void shareTargetToOtherApps(shareTarget)}
            onClose={closeShareSheet}
          />
        )}

        <ReportProblemModal
          open={reportModalOpen}
          onSubmit={submitProblemReport}
          onClose={() => setReportModalOpen(false)}
        />

        <Sheet
          open={Boolean(uploadFile)}
          onClose={() => !uploadingReel && setUploadFile(null)}
          busy={uploadingReel}
          eyebrow="SHARE A MOMENT"
          title="Create a reel"
          size="md"
        >
          {uploadFile && (
            <form className="reel-upload-form" onSubmit={(event) => void handleReelSubmit(event)}>
              <p className="upload-file-name">
                {uploadFile.name} · {(uploadFile.size / (1024 * 1024)).toFixed(1)} MB
              </p>
              <label className="settings-field">
                <span>Caption</span>
                <textarea
                  rows={3}
                  maxLength={2200}
                  value={reelCaption}
                  onChange={(event) => setReelCaption(event.target.value)}
                  placeholder="Add a caption..."
                />
              </label>
              <label className="settings-field">
                <span>Hashtags</span>
                <input
                  maxLength={300}
                  value={reelHashtags}
                  onChange={(event) => setReelHashtags(event.target.value)}
                  placeholder="#travel #everyday"
                />
                <small className="ui-field-hint">Separate hashtags with spaces or commas.</small>
              </label>
              <label className="settings-field">
                <span>Thumbnail image (optional)</span>
                <input
                  className="upload-thumbnail-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={selectReelThumbnail}
                />
                <small className="ui-field-hint">{thumbnailFile ? thumbnailFile.name : "JPG, PNG, WebP, or AVIF up to 10 MB."}</small>
              </label>
              <label className="settings-field">
                <span>Time-capsule unlock time (optional)</span>
                <input
                  type="datetime-local"
                  value={unlockDate}
                  onChange={(event) => setUnlockDate(event.target.value)}
                />
                <small className="ui-field-hint">Leave blank to share right away.</small>
              </label>
              {uploadingReel && (
                <div className="upload-progress" role="status">
                  <div>
                    <span>Uploading reel...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <progress value={uploadProgress} max={100} />
                </div>
              )}
              <div className="edit-profile-actions">
                <Button variant="secondary" disabled={uploadingReel} onClick={() => setUploadFile(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={uploadingReel}>
                  {uploadingReel ? "Publishing..." : "Publish reel"}
                </Button>
              </div>
            </form>
          )}
        </Sheet>

        <Toast message={toast} />

        {storyOpen && (
          <div className="modal-backdrop" onClick={() => setStoryOpen(null)}>
            <div className="story-modal" onClick={(event) => event.stopPropagation()}>
              <button type="button" className="modal-close" onClick={() => setStoryOpen(null)} aria-label="Close">
                <X size={19} />
              </button>
              <div className="story-modal-person">
                <Avatar src={storyOpen.avatar} alt={storyOpen.name} />
                <b>{storyOpen.name}</b>
                <small>@{storyOpen.handle}</small>
              </div>
              <div className="story-modal-content">
                <Sparkles size={28} />
                <b>A moment from {storyOpen.name.split(" ")[0]}</b>
                <span>Good things are happening here.</span>
              </div>
            </div>
          </div>
        )}
      </main>
    </MotionConfig>
  );
}

const STORY_DURATION_MS = 20_000;

function StoryViewerModal({
  viewer,
  currentUser,
  canGoPrev,
  onReply,
  onNext,
  onPrev,
  onClose
}: {
  viewer: { stories: Story[]; index: number };
  currentUser: Person;
  canGoPrev: boolean;
  onReply: (person: Person, text: string, mediaUrl?: string | null, storyCaption?: string) => Promise<boolean>;
  onNext: () => void;
  onPrev: () => void;
  onClose: () => void;
}) {
  const story = viewer.stories[viewer.index];
  const [progress, setProgress] = useState(0);
  const [replyText, setReplyText] = useState("");
  const [replyPaused, setReplyPaused] = useState(false);
  const [sendingReply, setSendingReply] = useState(false);

  const onNextRef = useRef(onNext);
  const elapsedRef = useRef(0);
  const activeStoryIdRef = useRef<string | null>(null);

  useEffect(() => {
    onNextRef.current = onNext;
  }, [onNext]);

  useEffect(() => {
    if (!story) return;
    if (activeStoryIdRef.current !== story.id) {
      activeStoryIdRef.current = story.id;
      elapsedRef.current = 0;
    }
    if (replyPaused) return;

    const start = performance.now() - elapsedRef.current;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      elapsedRef.current = elapsed;
      const pct = Math.min(100, (elapsed / STORY_DURATION_MS) * 100);
      setProgress(pct);
      if (elapsed < STORY_DURATION_MS) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    const remaining = Math.max(50, STORY_DURATION_MS - elapsedRef.current);
    const timeoutId = window.setTimeout(() => {
      onNextRef.current();
    }, remaining);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
    };
  }, [replyPaused, story]);

  if (!story) return null;

  const isOwnStory =
    story.person.handle === currentUser.handle ||
    (Boolean(story.person.id) && story.person.id === currentUser.id);

  const handleSendStoryReply = async (directGif?: GiphyItem | null) => {
    if (sendingReply || (!replyText.trim() && !directGif)) return;
    setSendingReply(true);
    try {
      const ok = await onReply(story.person, replyText, directGif?.url || null, story.caption);
      if (ok) {
        setReplyText("");
      }
    } finally {
      setSendingReply(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="story-modal" onClick={(event) => event.stopPropagation()}>
        <div className="story-modal-bars">
          {viewer.stories.map((item, idx) => (
            <div className="story-modal-progress" key={item.id}>
              <i
                style={{
                  width:
                    idx < viewer.index
                      ? "100%"
                      : idx === viewer.index
                        ? `${progress}%`
                        : "0%"
                }}
              />
            </div>
          ))}
        </div>

        <button type="button" className="modal-close" onClick={onClose} aria-label="Close story">
          <X size={19} />
        </button>

        <Link
          className="story-modal-person"
          href={`/profile/${encodeURIComponent(story.person.handle)}`}
          onClick={onClose}
        >
          <Avatar src={story.person.avatar} alt={story.person.name} />
          <span>
            <b>{story.person.name}</b>
            <small>{formatRelativeTime(story.createdAt)} · {viewer.index + 1}/{viewer.stories.length}</small>
          </span>
        </Link>

        <div className={`story-viewer-media ${!isOwnStory ? "has-reply" : ""}`}>
          {story.mediaType === "video" ? (
            <video key={story.id} src={story.mediaUrl} autoPlay playsInline muted loop />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={story.id} src={story.mediaUrl} alt={story.caption || `${story.person.name}'s story`} />
          )}
          {story.caption && <div className="story-viewer-caption">{story.caption}</div>}
        </div>

        {canGoPrev && (
          <button type="button" className="story-modal-prev" onClick={onPrev} aria-label="Previous story">
            <ArrowLeft size={20} />
          </button>
        )}
        <button type="button" className="story-modal-next" onClick={onNext} aria-label="Next story">
          <ArrowRight size={20} />
        </button>

        {!isOwnStory && (
          <form
            className="story-reply-bar"
            onSubmit={(event) => {
              event.preventDefault();
              void handleSendStoryReply();
            }}
          >
            <SmartInput
              value={replyText}
              onChange={setReplyText}
              placeholder={`Reply to @${story.person.handle}...`}
              ariaLabel={`Reply to ${story.person.name}'s story`}
              maxLength={1000}
              disabled={sendingReply}
              onFocusChange={setReplyPaused}
              onSelectGif={(gif) => {
                if (gif) void handleSendStoryReply(gif);
              }}
              onSubmit={() => void handleSendStoryReply()}
            />
            <button
              type="submit"
              className="send-button"
              disabled={!replyText.trim() || sendingReply}
              aria-label="Send story reply"
            >
              <Send size={15} />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function AddStoryModal({
  open,
  onClose,
  onPublish,
  flash
}: {
  open: boolean;
  onClose: () => void;
  onPublish: (payload: { file: File; caption: string }) => Promise<boolean>;
  flash: (msg: string) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleSelectFile = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0];
    event.target.value = "";
    if (!selected) return;
    const isImage = ALLOWED_POST_IMAGE_TYPES.includes(selected.type as (typeof ALLOWED_POST_IMAGE_TYPES)[number]);
    const isVideo = ALLOWED_POST_VIDEO_TYPES.includes(selected.type as (typeof ALLOWED_POST_VIDEO_TYPES)[number]);
    if (!isImage && !isVideo) {
      flash("Choose a JPG, PNG, WebP, AVIF, MP4, WebM, or MOV file.");
      return;
    }
    if (selected.size > MAX_POST_MEDIA_BYTES) {
      flash("Story media must be smaller than 50 MB.");
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file || busy) return;
    setBusy(true);
    try {
      const ok = await onPublish({ file, caption });
      if (ok) {
        setFile(null);
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
        setCaption("");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} busy={busy} eyebrow="24-HOUR STORY" title="Add to your story" size="md">
      <form className="reel-upload-form" onSubmit={(e) => void handleSubmit(e)}>
        <label className="story-upload-dropzone">
          <ImageIcon size={20} strokeWidth={ICON_STROKE} />
          <span>{file ? `${file.name} (${(file.size / (1024 * 1024)).toFixed(2)} MB)` : "Choose a photo or video (up to 50 MB)"}</span>
          <input
            className="visually-hidden-input"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm,video/quicktime"
            onChange={handleSelectFile}
          />
        </label>

        {previewUrl && (
          <div className="composer-media-preview">
            {file?.type.startsWith("video/") ? (
              <video src={previewUrl} controls playsInline muted />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewUrl} alt="Story preview" />
            )}
          </div>
        )}

        <label className="settings-field">
          <span>Caption (optional)</span>
          <input
            maxLength={300}
            value={caption}
            onChange={(event) => setCaption(event.target.value)}
            placeholder="Say something about this moment..."
          />
        </label>

        <div className="edit-profile-actions">
          <Button variant="secondary" disabled={busy} onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={!file || busy}>
            {busy ? "Sharing..." : "Share story"} <ArrowRight size={15} strokeWidth={ICON_STROKE} />
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

function AllStoriesModal({
  open,
  stories,
  currentUser,
  seenStoryIds,
  onClose,
  onOpenGroup,
  onAddStory
}: {
  open: boolean;
  stories: Story[];
  currentUser: Person;
  seenStoryIds: string[];
  onClose: () => void;
  onOpenGroup: (groupStories: Story[], startIndex: number) => void;
  onAddStory: () => void;
}) {
  const { allGroups } = useMemo(
    () => groupStoriesByProfile(stories, seenStoryIds, currentUser),
    [currentUser, seenStoryIds, stories]
  );

  return (
    <Sheet open={open} onClose={onClose} eyebrow="LAST 24 HOURS" title={`All stories (${stories.length})`} size="md">
      <div className="stories-modal-actions">
        <Button onClick={onAddStory}>
          <Plus size={14} strokeWidth={ICON_STROKE} /> Add your story
        </Button>
      </div>

      <div className="inbox-user-results">
        {allGroups.length ? (
          allGroups.map((group) => {
            const latest = group.stories[group.stories.length - 1];
            return (
              <button
                type="button"
                className="inbox-user-item story-list-row"
                key={group.key}
                onClick={() => onOpenGroup(group.stories, group.firstUnseenIndex)}
              >
                <span className={`story-ring story-ring-sm ${group.allSeen ? "seen" : ""}`}>
                  <Avatar src={group.person.avatar} alt={group.person.name} />
                </span>
                <span className="inbox-user-copy">
                  <b>{group.isOwn ? `${group.person.name} (You)` : group.person.name}</b>
                  <small>
                    @{group.person.handle} · {group.stories.length} {group.stories.length === 1 ? "story" : "stories"} · {formatRelativeTime(group.latestAt)}
                  </small>
                  {latest?.caption && <small>{latest.caption}</small>}
                </span>
                <ArrowRight size={15} strokeWidth={ICON_STROKE} />
              </button>
            );
          })
        ) : (
          <p className="search-hint">No active stories in the last 24 hours. Share the first one!</p>
        )}
      </div>
    </Sheet>
  );
}

function FindPeopleModal({
  open,
  currentUser,
  initialPeople,
  searchPeople,
  isFollowingUser,
  isFollowRequested,
  followLabel,
  onToggleFollow,
  onClose
}: {
  open: boolean;
  currentUser: Person;
  initialPeople: Person[];
  searchPeople: (query: string) => Promise<Person[]>;
  isFollowingUser: (handle: string) => boolean;
  isFollowRequested: (handle: string) => boolean;
  followLabel: (handle: string) => string;
  onToggleFollow: (handle: string, person?: Person) => Promise<void>;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [people, setPeople] = useState<Person[]>(initialPeople);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const timer = window.setTimeout(() => {
      if (!active) return;
      setLoading(true);
      void searchPeople(query)
        .then((res) => {
          if (active) setPeople(res);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 150);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [open, query, searchPeople]);

  return (
    <Sheet open={open} onClose={onClose} eyebrow="YOUR CIRCLES" title="Find your people" size="md">
      <label className="search-page-input inbox-search-input">
        <Search size={16} strokeWidth={ICON_STROKE} />
        <input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Filter by name or @username..."
          aria-label="Filter suggested users"
        />
        {query && (
          <button type="button" onClick={() => setQuery("")} aria-label="Clear filter">
            <X size={14} strokeWidth={ICON_STROKE} />
          </button>
        )}
      </label>

      <div className="inbox-user-results">
        {loading ? (
          <p className="search-hint">Loading people...</p>
        ) : people.filter((p) => p.id !== currentUser.id && p.handle !== currentUser.handle).length ? (
          people
            .filter((p) => p.id !== currentUser.id && p.handle !== currentUser.handle)
            .map((person) => {
              const followingState = isFollowingUser(person.handle);
              const requestedState = isFollowRequested(person.handle);
              return (
                <div className="inbox-user-item" key={person.id || person.handle}>
                  <Link
                    className="suggestion-person-link"
                    href={`/profile/${encodeURIComponent(person.handle)}`}
                    onClick={onClose}
                  >
                    <Avatar src={person.avatar} alt={person.name} />
                    <span className="inbox-user-copy">
                      <b>{person.name}</b>
                      <small>@{person.handle}</small>
                      {person.bio && <small>{person.bio}</small>}
                    </span>
                  </Link>
                  <Button
                    variant={followingState || requestedState ? "secondary" : "primary"}
                    size="sm"
                    onClick={() => void onToggleFollow(person.handle, person)}
                  >
                    {followingState || requestedState ? <Check size={13} strokeWidth={2} /> : <Plus size={13} strokeWidth={2} />}
                    {followLabel(person.handle)}
                  </Button>
                </div>
              );
            })
        ) : (
          <p className="search-hint">No suggested users match that filter.</p>
        )}
      </div>
    </Sheet>
  );
}

function EditProfileModal({
  currentUser,
  supabaseConfigured,
  profileBusy,
  flash,
  onClose,
  onSave
}: {
  currentUser: { name: string; handle: string; bio?: string; website?: string | null; isPrivate?: boolean; avatar: string };
  supabaseConfigured: boolean;
  profileBusy: boolean;
  flash: (msg: string) => void;
  onClose: () => void;
  onSave: (payload: {
    name: string;
    handle: string;
    bio: string;
    website: string;
    isPrivate: boolean;
    avatar: string;
    avatarFile: File | null;
    removePhoto: boolean;
  }) => Promise<void>;
}) {
  const [profileDraft, setProfileDraft] = useState({
    name: currentUser.name,
    handle: currentUser.handle,
    bio: currentUser.bio || "",
    website: currentUser.website || "",
    isPrivate: Boolean(currentUser.isPrivate),
    avatar: currentUser.avatar
  });
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarRemoved, setAvatarRemoved] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    };
  }, [previewObjectUrl]);

  const selectProfileImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const validationError = validateAvatarFile(file);
    if (validationError) {
      setAvatarError(validationError);
      flash(validationError);
      return;
    }
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    const objectUrl = URL.createObjectURL(file);
    setPreviewObjectUrl(objectUrl);
    setAvatarFile(file);
    setAvatarRemoved(false);
    setAvatarError("");
    setProfileDraft((prev) => ({ ...prev, avatar: objectUrl }));
  };

  const handleRemoveAvatar = () => {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      setPreviewObjectUrl(null);
    }
    setAvatarFile(null);
    setAvatarRemoved(true);
    setAvatarError("");
    setProfileDraft((prev) => ({ ...prev, avatar: DEFAULT_AVATAR }));
  };

  const canRemovePhoto = !avatarRemoved && (Boolean(avatarFile) || profileDraft.avatar !== DEFAULT_AVATAR);

  return (
    <Sheet open onClose={onClose} busy={profileBusy} eyebrow="YOUR ORBIT" title="Edit profile" size="md">
      <form
        className="reel-upload-form"
        onSubmit={(event) => {
          event.preventDefault();
          void onSave({ ...profileDraft, avatarFile, removePhoto: avatarRemoved });
        }}
      >
        <div className="edit-avatar-section">
          <div className="edit-avatar-row">
            <Avatar src={profileDraft.avatar} alt="Profile avatar preview" />
            <div className="edit-avatar-controls">
              <div className="edit-avatar-buttons">
                <label className="outline-button">
                  Change photo
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={selectProfileImage}
                  />
                </label>
                <Button
                  variant="danger"
                  size="sm"
                  disabled={!canRemovePhoto || profileBusy}
                  onClick={handleRemoveAvatar}
                >
                  <Trash2 size={13} strokeWidth={ICON_STROKE} /> Remove photo
                </Button>
              </div>
              <small className="avatar-hint">
                {avatarFile
                  ? `Preview: ${avatarFile.name} (${(avatarFile.size / 1024).toFixed(0)} KB)`
                  : avatarRemoved
                    ? "Default avatar selected — save to remove photo."
                    : "JPG, PNG, WebP, or AVIF up to 2 MB."}
              </small>
            </div>
          </div>
          {avatarError && (
            <p className="auth-error" role="alert">
              {avatarError}
            </p>
          )}
        </div>

        <label className="settings-field">
          <span>Name</span>
          <input
            required
            maxLength={60}
            value={profileDraft.name}
            onChange={(event) => setProfileDraft((p) => ({ ...p, name: event.target.value }))}
          />
        </label>
        <label className="settings-field">
          <span>Username</span>
          <input
            required
            minLength={3}
            maxLength={30}
            value={profileDraft.handle}
            onChange={(event) => setProfileDraft((p) => ({ ...p, handle: event.target.value }))}
          />
          <small className="ui-field-hint">3–30 letters, numbers, dots, or underscores.</small>
        </label>
        <label className="settings-field">
          <span>Bio</span>
          <textarea
            maxLength={160}
            rows={3}
            value={profileDraft.bio}
            onChange={(event) => setProfileDraft((p) => ({ ...p, bio: event.target.value }))}
            placeholder="A little about you..."
          />
        </label>
        <label className="settings-field">
          <span>Website</span>
          <input
            type="url"
            maxLength={300}
            value={profileDraft.website}
            onChange={(event) => setProfileDraft((p) => ({ ...p, website: event.target.value }))}
            placeholder="https://"
          />
        </label>
        {supabaseConfigured && (
          <label className="private-account-setting">
            <input
              type="checkbox"
              checked={Boolean(profileDraft.isPrivate)}
              onChange={(event) => setProfileDraft((p) => ({ ...p, isPrivate: event.target.checked }))}
            />
            <span>
              <b>Private account</b>
              <small>Only approved followers can view your posts and reels.</small>
            </span>
          </label>
        )}
        <div className="edit-profile-actions">
          <Button variant="secondary" disabled={profileBusy} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={profileBusy}>
            {profileBusy ? "Saving..." : "Save changes"} <Check size={14} strokeWidth={2} />
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

function ShareBottomSheet({
  target,
  currentUser,
  chats,
  fallbackPeople,
  searchPeople,
  onSend,
  onCopyLink,
  onNativeShare,
  onClose
}: {
  target: ShareTarget;
  currentUser: Person;
  chats: Array<{ id: string; person: Person; preview: string; time: string }>;
  fallbackPeople: Person[];
  searchPeople: (query: string) => Promise<Person[]>;
  onSend: (target: ShareTarget, recipients: Person[], note: string) => Promise<boolean>;
  onCopyLink: () => void;
  onNativeShare: () => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Person[]>([]);
  const [note, setNote] = useState("");
  const [searchedPeople, setSearchedPeople] = useState<Person[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let active = true;
    const trimmed = query.trim();
    const timer = window.setTimeout(() => {
      if (!trimmed) {
        setSearchedPeople(null);
        setSearching(false);
        return;
      }
      setSearching(true);
      void searchPeople(trimmed)
        .then((results) => {
          if (active) setSearchedPeople(results);
        })
        .finally(() => {
          if (active) setSearching(false);
        });
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, searchPeople]);

  const recipientRows = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    const recentChatMap = new Map<string, { person: Person; subtitle: string; isRecent: boolean }>();

    for (const chat of chats) {
      const p = chat.person;
      if (p.handle === currentUser.handle || (p.id && p.id === currentUser.id)) continue;
      if (
        trimmed &&
        !p.name.toLowerCase().includes(trimmed) &&
        !p.handle.toLowerCase().includes(trimmed)
      ) {
        continue;
      }
      recentChatMap.set(p.id || p.handle, {
        person: p,
        subtitle: `@${p.handle} · ${chat.preview}`,
        isRecent: true
      });
    }

    const extraSource = searchedPeople ?? fallbackPeople;
    for (const p of extraSource) {
      if (p.handle === currentUser.handle || (p.id && p.id === currentUser.id)) continue;
      const key = p.id || p.handle;
      if (recentChatMap.has(key)) continue;
      if (
        trimmed &&
        !p.name.toLowerCase().includes(trimmed) &&
        !p.handle.toLowerCase().includes(trimmed)
      ) {
        continue;
      }
      recentChatMap.set(key, {
        person: p,
        subtitle: `@${p.handle}`,
        isRecent: false
      });
    }

    return Array.from(recentChatMap.values());
  }, [chats, currentUser.handle, currentUser.id, fallbackPeople, query, searchedPeople]);

  const isSelected = (person: Person) =>
    selected.some((item) => (item.id && person.id ? item.id === person.id : item.handle === person.handle));

  const toggleRecipient = (person: Person) => {
    setSelected((prev) => {
      const exists = prev.some((item) =>
        item.id && person.id ? item.id === person.id : item.handle === person.handle
      );
      if (exists) {
        return prev.filter((item) => (item.id && person.id ? item.id !== person.id : item.handle !== person.handle));
      }
      return [...prev, person];
    });
  };

  const handleSend = async (event: FormEvent) => {
    event.preventDefault();
    if (!selected.length || sending) return;
    setSending(true);
    try {
      const ok = await onSend(target, selected, note);
      if (ok) onClose();
    } finally {
      setSending(false);
    }
  };

  const targetTitle = target.kind === "post" ? "Share post" : "Share reel";
  const author = target.kind === "post" ? target.post.person : target.reel.person;
  const excerpt =
    target.kind === "post"
      ? target.post.text || (target.post.feeling ? `Feeling ${target.post.feeling}` : "Media post")
      : target.reel.caption || "Short video reel";

  return (
    <Sheet open onClose={onClose} busy={sending} variant="bottom" eyebrow="SEND IN DIRECT" title={targetTitle} size="md">
      <form className="share-sheet-form" onSubmit={(event) => void handleSend(event)}>
        <div className="share-sheet-preview">
          <Avatar className="avatar tiny-avatar" src={author.avatar || DEFAULT_AVATAR} alt={author.name} />
          <div className="share-sheet-preview-copy">
            <b>@{author.handle}</b>
            <small>{excerpt}</small>
          </div>
        </div>

        <label className="search-page-input share-sheet-search">
          <Search size={15} strokeWidth={ICON_STROKE} />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search people or recent chats..."
            aria-label="Search people or chats to share with"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label="Clear share search">
              <X size={14} strokeWidth={ICON_STROKE} />
            </button>
          )}
        </label>

        {selected.length > 0 && (
          <div className="share-selected-chips" aria-label="Selected recipients">
            {selected.map((person) => (
              <button
                type="button"
                className="share-selected-chip"
                key={person.id || person.handle}
                onClick={() => toggleRecipient(person)}
              >
                <span>{person.name}</span>
                <X size={12} strokeWidth={2} />
              </button>
            ))}
          </div>
        )}

        <div className="share-recipients-list">
          {searching ? (
            <p className="search-hint">Searching people...</p>
          ) : recipientRows.length ? (
            recipientRows.map(({ person, subtitle, isRecent }) => {
              const checked = isSelected(person);
              return (
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  className={`share-recipient-row ${checked ? "selected" : ""}`}
                  key={person.id || person.handle}
                  onClick={() => toggleRecipient(person)}
                >
                  <Avatar className="avatar" src={person.avatar || DEFAULT_AVATAR} alt={person.name} />
                  <span className="share-recipient-copy">
                    <b>
                      {person.name}
                      {isRecent && <span className="share-recent-badge">Recent</span>}
                    </b>
                    <small>{subtitle}</small>
                  </span>
                  <span className={`share-check ${checked ? "checked" : ""}`} aria-hidden="true">
                    {checked && <Check size={13} strokeWidth={2.2} />}
                  </span>
                </button>
              );
            })
          ) : (
            <p className="search-hint">No people or conversations match that search.</p>
          )}
        </div>

        <div className="share-sheet-compose">
          <input
            type="text"
            value={note}
            maxLength={4000}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Write a message (optional)..."
            aria-label="Optional note"
          />
          <Button type="submit" disabled={!selected.length || sending}>
            {sending
              ? "Sending..."
              : selected.length > 1
                ? `Send (${selected.length})`
                : "Send"}
            <Send size={14} strokeWidth={ICON_STROKE} />
          </Button>
        </div>

        <div className="share-sheet-secondary">
          <Button variant="secondary" onClick={onCopyLink}>
            <Copy size={14} strokeWidth={ICON_STROKE} />
            <span>Copy link</span>
          </Button>
          <Button variant="secondary" onClick={onNativeShare}>
            <Share2 size={14} strokeWidth={ICON_STROKE} />
            <span>Share to other apps</span>
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

function ReportProblemModal({
  open,
  onSubmit,
  onClose
}: {
  open: boolean;
  onSubmit: (reason: string) => Promise<boolean>;
  onClose: () => void;
}) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!reason.trim() || busy) return;
    setBusy(true);
    try {
      const ok = await onSubmit(reason);
      if (ok) setReason("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} busy={busy} eyebrow="SUPPORT" title="Report a problem" size="sm">
      <form className="reel-upload-form" onSubmit={(e) => void handleSubmit(e)}>
        <label className="settings-field">
          <span>What happened?</span>
          <textarea
            required
            minLength={3}
            maxLength={1000}
            rows={4}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Describe a bug, safety concern, or broken feature..."
          />
        </label>
        <div className="edit-profile-actions">
          <Button variant="secondary" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={reason.trim().length < 3 || busy}>
            {busy ? "Sending..." : "Submit report"}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}
