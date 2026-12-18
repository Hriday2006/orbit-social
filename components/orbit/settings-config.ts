import {
  Archive,
  AtSign,
  BellRing,
  EyeOff,
  Globe,
  HeartHandshake,
  HeartOff,
  KeyRound,
  LifeBuoy,
  MessageSquareLock,
  MessageSquareText,
  Palette,
  ShieldCheck,
  Sparkles,
  SlidersHorizontal,
  UserMinus,
  UserPen,
  UserX,
  VolumeX
} from "lucide-react";
import type { ComponentType } from "react";

export type SettingsSectionId =
  | "edit-profile"
  | "notifications"
  | "privacy"
  | "close-friends"
  | "blocked"
  | "story"
  | "messages"
  | "comments"
  | "tags-and-mentions"
  | "restricted"
  | "hidden-words"
  | "muted"
  | "hide-like-counts"
  | "appearance"
  | "language"
  | "accessibility"
  | "archive"
  | "help"
  | "account";

export type SettingsMenuItem = {
  id: SettingsSectionId;
  label: string;
  description: string;
  group: "Profile & Privacy" | "Interactions & Safety" | "Preferences & Content" | "Support & Account";
  icon: ComponentType<{ size?: number; strokeWidth?: number }>;
};

export const SETTINGS_ITEMS: SettingsMenuItem[] = [
  { id: "edit-profile", label: "Edit profile", description: "Photo, name, bio, and link", group: "Profile & Privacy", icon: UserPen },
  { id: "notifications", label: "Notifications", description: "Likes, comments, follows, and messages", group: "Profile & Privacy", icon: BellRing },
  { id: "privacy", label: "Privacy", description: "Private account and visibility", group: "Profile & Privacy", icon: ShieldCheck },
  { id: "close-friends", label: "Close friends", description: "Choose who sees close-friends stories", group: "Profile & Privacy", icon: HeartHandshake },
  { id: "blocked", label: "Blocked", description: "Accounts you blocked", group: "Profile & Privacy", icon: UserX },

  { id: "story", label: "Story settings", description: "Audience, replies, and archiving", group: "Interactions & Safety", icon: Sparkles },
  { id: "messages", label: "Messages", description: "Who can message you and read receipts", group: "Interactions & Safety", icon: MessageSquareLock },
  { id: "comments", label: "Comments", description: "Control who comments on your posts", group: "Interactions & Safety", icon: MessageSquareText },
  { id: "tags-and-mentions", label: "Tags and mentions", description: "Control tags and @mentions", group: "Interactions & Safety", icon: AtSign },
  { id: "restricted", label: "Restricted", description: "Limit unwanted interactions quietly", group: "Interactions & Safety", icon: UserMinus },
  { id: "hidden-words", label: "Hidden words", description: "Filter words from comments and DMs", group: "Interactions & Safety", icon: EyeOff },
  { id: "muted", label: "Muted", description: "Mute posts or stories from accounts", group: "Interactions & Safety", icon: VolumeX },

  { id: "hide-like-counts", label: "Hide like counts", description: "Hide like numbers across posts and reels", group: "Preferences & Content", icon: HeartOff },
  { id: "appearance", label: "Appearance", description: "Theme and surface preferences", group: "Preferences & Content", icon: Palette },
  { id: "language", label: "Language", description: "Preferred app language", group: "Preferences & Content", icon: Globe },
  { id: "accessibility", label: "Accessibility", description: "Motion, contrast, and captions", group: "Preferences & Content", icon: SlidersHorizontal },
  { id: "archive", label: "Archive", description: "Your saved stories and past moments", group: "Preferences & Content", icon: Archive },

  { id: "help", label: "Help", description: "Support resources and reporting", group: "Support & Account", icon: LifeBuoy },
  { id: "account", label: "Account", description: "Password, security, and deletion", group: "Support & Account", icon: KeyRound }
];

export const SETTINGS_GROUPS: Array<SettingsMenuItem["group"]> = [
  "Profile & Privacy",
  "Interactions & Safety",
  "Preferences & Content",
  "Support & Account"
];

export function isValidSettingsSection(value: string): value is SettingsSectionId {
  return SETTINGS_ITEMS.some((item) => item.id === value);
}
