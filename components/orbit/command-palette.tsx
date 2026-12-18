"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  Bookmark,
  Clapperboard,
  Hash,
  Monitor,
  Moon,
  PlusCircle,
  Search,
  Settings,
  Sun,
  X
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Avatar } from "@/components/avatar";
import { useOrbit } from "@/lib/orbit/context";
import { demoPeople, type Person } from "@/lib/orbit/types";
import { SETTINGS_ITEMS } from "./settings-config";

type CommandEntry = {
  id: string;
  section: "Quick actions" | "People" | "Reels" | "Hashtags" | "Settings";
  title: string;
  subtitle?: string;
  avatar?: string;
  icon?: "reel" | "tag" | "settings" | "activity" | "saved" | "sun" | "moon" | "system" | "create" | "search";
  perform: () => void;
};

export function CommandPalette({
  open,
  onClose,
  onOpenCreate
}: {
  open: boolean;
  onClose: () => void;
  onOpenCreate: () => void;
}) {
  const router = useRouter();
  const {
    currentUser,
    suggestedPeople,
    supabaseConfigured,
    reels,
    posts,
    setDarkMode,
    updateSettings,
    setSearch,
    setSearchType,
    searchPeopleForInbox
  } = useOrbit();

  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [remotePeople, setRemotePeople] = useState<Person[]>([]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) return;
    let active = true;
    const timer = window.setTimeout(() => {
      void searchPeopleForInbox(trimmed).then((results) => {
        if (active) setRemotePeople(results);
      });
    }, 150);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [open, query, searchPeopleForInbox]);

  const entries = useMemo<CommandEntry[]>(() => {
    const raw = query.trim().toLowerCase().replace(/^[@#]/, "");
    const items: CommandEntry[] = [];

    const peoplePool = new Map<string, Person>();
    [currentUser, ...(supabaseConfigured ? suggestedPeople : demoPeople), ...remotePeople].forEach((p) =>
      peoplePool.set(p.handle, p)
    );
    const matchedPeople = Array.from(peoplePool.values())
      .filter((p) => !raw || p.name.toLowerCase().includes(raw) || p.handle.toLowerCase().includes(raw))
      .slice(0, raw ? 5 : 3);

    for (const person of matchedPeople) {
      items.push({
        id: `person-${person.handle}`,
        section: "People",
        title: person.name,
        subtitle: `@${person.handle}`,
        avatar: person.avatar,
        perform: () => router.push(`/profile/${encodeURIComponent(person.handle)}`)
      });
    }

    const matchedReels = reels
      .filter((r) => !raw || `${r.caption} ${r.person.name} ${r.person.handle}`.toLowerCase().includes(raw))
      .slice(0, raw ? 4 : 2);
    for (const reel of matchedReels) {
      items.push({
        id: `reel-${reel.id}`,
        section: "Reels",
        title: reel.caption || `Reel by @${reel.person.handle}`,
        subtitle: `@${reel.person.handle}`,
        icon: "reel",
        perform: () => router.push(`/reels/${encodeURIComponent(reel.id)}`)
      });
    }

    const allHashtags = Array.from(
      new Set([...posts.flatMap((p) => p.hashtags || []), ...reels.flatMap((r) => r.hashtags || [])])
    );
    const matchedTags = allHashtags
      .filter((tag) => !raw || tag.toLowerCase().includes(raw))
      .slice(0, raw ? 4 : 3);
    for (const tag of matchedTags) {
      items.push({
        id: `tag-${tag}`,
        section: "Hashtags",
        title: `#${tag}`,
        subtitle: "Explore tagged posts and reels",
        icon: "tag",
        perform: () => {
          setSearch(`#${tag}`);
          setSearchType("Hashtags");
          router.push(`/search?q=${encodeURIComponent(`#${tag}`)}&type=Hashtags`);
        }
      });
    }

    const matchedSettings = SETTINGS_ITEMS.filter(
      (item) => !raw || `${item.label} ${item.description} ${item.group}`.toLowerCase().includes(raw)
    ).slice(0, raw ? 6 : 3);
    for (const setting of matchedSettings) {
      items.push({
        id: `setting-${setting.id}`,
        section: "Settings",
        title: setting.label,
        subtitle: setting.description,
        icon: "settings",
        perform: () => router.push(`/settings/${setting.id}`)
      });
    }

    const allQuickActions: CommandEntry[] = [
      {
        id: "action-create",
        section: "Quick actions",
        title: "Create post, story, or reel",
        subtitle: "Open creation studio",
        icon: "create",
        perform: () => onOpenCreate()
      },
      {
        id: "action-theme-light",
        section: "Quick actions",
        title: "Theme: Light mode",
        subtitle: "Switch appearance to light",
        icon: "sun",
        perform: () => {
          setDarkMode(false);
          void updateSettings({ appearance: "light" });
        }
      },
      {
        id: "action-theme-dark",
        section: "Quick actions",
        title: "Theme: Dark mode",
        subtitle: "Switch appearance to dark",
        icon: "moon",
        perform: () => {
          setDarkMode(true);
          void updateSettings({ appearance: "dark" });
        }
      },
      {
        id: "action-theme-system",
        section: "Quick actions",
        title: "Theme: System default",
        subtitle: "Match device theme automatically",
        icon: "system",
        perform: () => {
          void updateSettings({ appearance: "system" });
        }
      },
      {
        id: "action-activity",
        section: "Quick actions",
        title: "Your activity",
        subtitle: "Likes, posts, and search history",
        icon: "activity",
        perform: () => router.push("/activity")
      },
      {
        id: "action-saved",
        section: "Quick actions",
        title: "Saved collection",
        subtitle: "View saved posts and reels",
        icon: "saved",
        perform: () => router.push("/saved")
      }
    ];
    const quickActions = allQuickActions.filter(
      (a) => !raw || `${a.title} ${a.subtitle || ""}`.toLowerCase().includes(raw)
    );

    items.push(...quickActions);

    if (raw) {
      items.push({
        id: "search-all",
        section: "Quick actions",
        title: `Search all for “${query.trim()}”`,
        subtitle: "Open full search results page",
        icon: "search",
        perform: () => {
          setSearch(query.trim());
          setSearchType("All");
          router.push(`/search?q=${encodeURIComponent(query.trim())}`);
        }
      });
    }

    return items;
  }, [
    currentUser,
    onOpenCreate,
    posts,
    query,
    reels,
    remotePeople,
    router,
    setDarkMode,
    setSearch,
    setSearchType,
    suggestedPeople,
    supabaseConfigured,
    updateSettings
  ]);

  const safeActiveIndex = Math.min(activeIndex, Math.max(0, entries.length - 1));

  useEffect(() => {
    if (!open) return;
    const handleKeys = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        setActiveIndex((prev) => (entries.length ? (prev + 1) % entries.length : 0));
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setActiveIndex((prev) => (entries.length ? (prev - 1 + entries.length) % entries.length : 0));
      } else if (event.key === "Enter" && entries[safeActiveIndex]) {
        event.preventDefault();
        entries[safeActiveIndex].perform();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeys);
    return () => window.removeEventListener("keydown", handleKeys);
  }, [entries, onClose, open, safeActiveIndex]);

  const sections = useMemo(() => {
    const groups = new Map<CommandEntry["section"], Array<{ item: CommandEntry; index: number }>>();
    entries.forEach((item, index) => {
      const list = groups.get(item.section) || [];
      list.push({ item, index });
      groups.set(item.section, list);
    });
    return Array.from(groups.entries());
  }, [entries]);

  const renderIcon = (icon?: CommandEntry["icon"]) => {
    switch (icon) {
      case "reel":
        return <Clapperboard size={16} strokeWidth={1.85} />;
      case "tag":
        return <Hash size={16} strokeWidth={1.85} />;
      case "settings":
        return <Settings size={16} strokeWidth={1.85} />;
      case "activity":
        return <Activity size={16} strokeWidth={1.85} />;
      case "saved":
        return <Bookmark size={16} strokeWidth={1.85} />;
      case "sun":
        return <Sun size={16} strokeWidth={1.85} />;
      case "moon":
        return <Moon size={16} strokeWidth={1.85} />;
      case "system":
        return <Monitor size={16} strokeWidth={1.85} />;
      case "create":
        return <PlusCircle size={16} strokeWidth={1.85} />;
      default:
        return <Search size={16} strokeWidth={1.85} />;
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="cmdk-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
        >
          <motion.div
            className="cmdk-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="cmdk-input-row">
              <Search size={17} strokeWidth={1.85} />
              <input
                id="command-palette-input"
                name="command-query"
                autoFocus
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActiveIndex(0);
                }}
                placeholder="Jump to people, reels, #tags, settings, or theme..."
                aria-label="Command search"
              />
              {query && (
                <button type="button" className="ui-icon-btn" onClick={() => setQuery("")} aria-label="Clear query">
                  <X size={15} strokeWidth={1.85} />
                </button>
              )}
              <kbd className="cmdk-esc">Esc</kbd>
            </div>

            <div className="cmdk-results" role="listbox" aria-label="Command results">
              {sections.length ? (
                sections.map(([sectionName, groupItems]) => (
                  <div className="cmdk-group" key={sectionName}>
                    <span className="cmdk-group-label">{sectionName}</span>
                    {groupItems.map(({ item, index }) => (
                      <button
                        type="button"
                        key={item.id}
                        role="option"
                        aria-selected={index === safeActiveIndex}
                        className={`cmdk-item ${index === safeActiveIndex ? "is-active" : ""}`}
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => {
                          item.perform();
                          onClose();
                        }}
                      >
                        {item.avatar ? (
                          <Avatar className="avatar tiny-avatar" src={item.avatar} alt={item.title} />
                        ) : (
                          <span className="cmdk-item-icon">{renderIcon(item.icon)}</span>
                        )}
                        <span className="cmdk-item-copy">
                          <b>{item.title}</b>
                          {item.subtitle && <small>{item.subtitle}</small>}
                        </span>
                      </button>
                    ))}
                  </div>
                ))
              ) : (
                <p className="cmdk-empty">No matching results.</p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
