export type Person = {
  id?: string;
  name: string;
  handle: string;
  avatar: string;
  bio?: string;
  website?: string | null;
  isPrivate?: boolean;
  followers?: number;
  following?: number;
};

export type Post = {
  id: string;
  person: Person;
  time: string;
  text: string;
  image?: string;
  video?: string;
  gifUrl?: string | null;
  mediaPath?: string | null;
  mediaType?: "image" | "video" | null;
  feeling?: string | null;
  likes: number;
  comments: number;
  liked?: boolean;
  saved?: boolean;
  tag?: string;
  hashtags?: string[];
};

export type Story = {
  id: string;
  person: Person;
  mediaUrl: string;
  mediaType: "image" | "video";
  caption: string;
  audience?: "everyone" | "close_friends";
  createdAt: string;
  expiresAt: string;
};

export type UserSettings = {
  notifyLikes: boolean;
  notifyComments: boolean;
  notifyFollows: boolean;
  notifyMessages: boolean;
  pauseAllNotifications: boolean;
  storyAudience: "everyone" | "close_friends";
  allowStoryReplies: "everyone" | "followers" | "off";
  archiveStories: boolean;
  whoCanMessage: "everyone" | "followers" | "none";
  showReadReceipts: boolean;
  whoCanComment: "everyone" | "followers" | "none";
  filterHiddenWords: boolean;
  whoCanTag: "everyone" | "followers" | "none";
  whoCanMention: "everyone" | "followers" | "none";
  hideLikeCounts: boolean;
  appearance: "system" | "light" | "dark";
  language: "en" | "es" | "fr" | "de" | "hi" | "ja";
  reducedMotion: boolean;
  highContrast: boolean;
  autoCaptions: boolean;
};

export const DEFAULT_USER_SETTINGS: UserSettings = {
  notifyLikes: true,
  notifyComments: true,
  notifyFollows: true,
  notifyMessages: true,
  pauseAllNotifications: false,
  storyAudience: "everyone",
  allowStoryReplies: "everyone",
  archiveStories: true,
  whoCanMessage: "everyone",
  showReadReceipts: true,
  whoCanComment: "everyone",
  filterHiddenWords: true,
  whoCanTag: "everyone",
  whoCanMention: "everyone",
  hideLikeCounts: false,
  appearance: "system",
  language: "en",
  reducedMotion: false,
  highContrast: false,
  autoCaptions: true
};

export type MutedAccount = {
  person: Person;
  mutePosts: boolean;
  muteStories: boolean;
};

export type HiddenWordEntry = {
  id: string;
  word: string;
  hideComments: boolean;
  hideMessages: boolean;
};

export type ReelComment = {
  id: string;
  userId?: string;
  name: string;
  body: string;
  gifUrl?: string | null;
  likes: number;
  liked?: boolean;
  parentId?: string | null;
};

export type Reel = {
  id: string;
  person: Person;
  caption: string;
  video: string;
  poster?: string;
  videoPath?: string;
  thumbnailPath?: string | null;
  hashtags?: string[];
  unlockAt?: string | null;
  likes: number;
  liked?: boolean;
  saved?: boolean;
  comments: ReelComment[];
};

export type OrbitNotification = {
  id: string;
  person: Person;
  text: string;
  time: string;
  kind: string;
  readAt: string | null;
};

export type SharedPostPreview = {
  id: string;
  authorName: string;
  authorHandle: string;
  authorAvatar: string;
  text: string;
  mediaUrl?: string;
  mediaType?: "image" | "video" | null;
  feeling?: string | null;
};

export type SharedReelPreview = {
  id: string;
  authorName: string;
  authorHandle: string;
  authorAvatar: string;
  caption: string;
  posterUrl?: string;
};

export type ShareTarget =
  | { kind: "post"; post: Post }
  | { kind: "reel"; reel: Reel };

export type ChatMessage = {
  id?: string;
  from: "me" | "them";
  text: string;
  createdAt?: string;
  messageType?: "text" | "post_share" | "reel_share" | "gif";
  mediaUrl?: string | null;
  sharedPostId?: string | null;
  sharedReelId?: string | null;
  sharedPost?: SharedPostPreview | null;
  sharedReel?: SharedReelPreview | null;
};

export type Chat = {
  id: string;
  person: Person;
  preview: string;
  time: string;
  unread: boolean;
  messages: ChatMessage[];
};

export type SearchType = "All" | "People" | "Accounts" | "Reels" | "Posts" | "Hashtags";

export type ProfileRow = {
  id: string;
  username: string;
  display_name: string;
  bio: string | null;
  avatar_url: string | null;
  website: string | null;
  is_private: boolean;
};

export const avatarUrl = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=160&h=160&q=80`;

export const photoUrl = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1100&q=85`;

export const DEFAULT_AVATAR = avatarUrl("photo-1534528741775-53994a69daeb");

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
export const ALLOWED_AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"] as const;

export const MAX_POST_MEDIA_BYTES = 50 * 1024 * 1024;
export const ALLOWED_POST_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"] as const;
export const ALLOWED_POST_VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"] as const;

export const FEELING_OPTIONS = [
  "😊 Happy",
  "✨ Inspired",
  "☕ Cozy",
  "🌿 Grateful",
  "📚 Focused",
  "🎧 Vibing",
  "🌤️ Calm",
  "🎉 Celebrating"
] as const;

export const demoUser: Person = {
  id: "demo-alex",
  name: "Alex Morgan",
  handle: "alexmorgan",
  avatar: DEFAULT_AVATAR,
  bio: "Collecting little moments, good books & places with good light. ✨"
};

export const demoPeople: Person[] = [
  { id: "demo-maya", name: "Maya Chen", handle: "mayacreates", avatar: avatarUrl("photo-1531123897727-8f129e1688ce"), bio: "Slow mornings, film frames & coffee." },
  { id: "demo-jordan", name: "Jordan Lee", handle: "jordanlee", avatar: avatarUrl("photo-1500648767791-00dcc994a43e"), bio: "Trail runner & weekend photographer." },
  { id: "demo-sam", name: "Sam Rivera", handle: "samrivera", avatar: avatarUrl("photo-1506794778202-cad84cf45f1d"), bio: "Notes on design, systems & craft." },
  { id: "demo-nina", name: "Nina Park", handle: "ninapark", avatar: avatarUrl("photo-1517841905240-472988babdf9"), bio: "Color palettes and quiet corners." },
  { id: "demo-theo", name: "Theo Brooks", handle: "theobrooks", avatar: avatarUrl("photo-1507003211169-0a1dd7228f2d"), bio: "Books, architecture & playlists." }
];

export const starterPosts: Post[] = [
  {
    id: "demo-post-1",
    person: demoPeople[0],
    time: "18 min ago",
    text: "Took the long way home and found this little pocket of quiet. Needed that today ☁️ #photography #softlife",
    image: photoUrl("photo-1470770841072-f978cf4d019e"),
    mediaType: "image",
    feeling: "🌤️ Calm",
    likes: 284,
    comments: 2,
    tag: "photography",
    hashtags: ["photography", "softlife"]
  },
  {
    id: "demo-post-2",
    person: demoPeople[1],
    time: "1 hour ago",
    text: "A few frames from a very good Saturday on the coastal ridge. #travel #weekendwandering",
    image: photoUrl("photo-1492684223066-81342ee5ff30"),
    mediaType: "image",
    feeling: "✨ Inspired",
    likes: 96,
    comments: 1,
    tag: "travel",
    hashtags: ["travel", "weekendwandering"]
  },
  {
    id: "demo-post-3",
    person: demoPeople[2],
    time: "3 hours ago",
    text: "Hot take: the best design ideas happen when you step away from the screen for a bit. #design #culture",
    feeling: "🌿 Grateful",
    likes: 42,
    comments: 0,
    tag: "design",
    hashtags: ["design", "culture", "currentlyreading"]
  }
];

export const starterPostComments: Record<string, string[]> = {
  "demo-post-1": ["Maya Chen: The light out here is unreal.", "Jordan Lee: Saving this spot for the weekend!"],
  "demo-post-2": ["Nina Park: Such a good frame."]
};

export const starterStories: Story[] = [
  {
    id: "demo-story-1",
    person: demoPeople[0],
    mediaUrl: photoUrl("photo-1490750967868-88aa4486c946"),
    mediaType: "image",
    caption: "Morning blooms outside the studio.",
    createdAt: new Date(Date.now() - 45 * 60_000).toISOString(),
    expiresAt: new Date(Date.now() + 23 * 3600_000).toISOString()
  },
  {
    id: "demo-story-2",
    person: demoPeople[1],
    mediaUrl: photoUrl("photo-1470770841072-f978cf4d019e"),
    mediaType: "image",
    caption: "Trail views before the fog cleared.",
    createdAt: new Date(Date.now() - 2 * 3600_000).toISOString(),
    expiresAt: new Date(Date.now() + 22 * 3600_000).toISOString()
  },
  {
    id: "demo-story-3",
    person: demoPeople[3],
    mediaUrl: photoUrl("photo-1492684223066-81342ee5ff30"),
    mediaType: "image",
    caption: "Color studies for this week.",
    createdAt: new Date(Date.now() - 4 * 3600_000).toISOString(),
    expiresAt: new Date(Date.now() + 20 * 3600_000).toISOString()
  }
];

export const starterReels: Reel[] = [
  {
    id: "reel-1",
    person: demoPeople[0],
    caption: "A tiny reminder to slow down and notice the little things 🌼",
    video: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
    poster: photoUrl("photo-1490750967868-88aa4486c946"),
    hashtags: ["softlife", "photography"],
    likes: 1240,
    comments: [
      { id: "demo-comment-1", userId: "demo-maya", name: "Maya", body: "This made my day 🌼", likes: 0 },
      { id: "demo-comment-2", userId: "demo-jordan", name: "Jordan", body: "Needed this reminder.", likes: 0 }
    ]
  },
  {
    id: "reel-2",
    person: demoPeople[1],
    caption: "Weekend scenes from the trail. Getting outside fixes everything.",
    video: "https://media.w3.org/2010/05/sintel/trailer.mp4",
    poster: photoUrl("photo-1470770841072-f978cf4d019e"),
    hashtags: ["weekendwandering", "travel"],
    likes: 583,
    comments: [
      { id: "demo-comment-3", userId: "demo-sam", name: "Sam", body: "Where is this?", likes: 0 },
      { id: "demo-comment-4", userId: "demo-nina", name: "Nina", body: "Such a good view.", likes: 0 }
    ]
  },
  {
    id: "reel-3",
    person: demoPeople[3],
    caption: "A little bit of magic from my camera roll ✨",
    video: "https://media.w3.org/2010/05/bunny/trailer.mp4",
    poster: photoUrl("photo-1492684223066-81342ee5ff30"),
    hashtags: ["currentlyreading", "culture"],
    likes: 892,
    comments: [
      { id: "demo-comment-5", userId: "demo-theo", name: "Theo", body: "Love the colors!", likes: 0 },
      { id: "demo-comment-6", userId: "demo-maya", name: "Maya", body: "More of these please.", likes: 0 }
    ]
  }
];

export const initialChats: Chat[] = [
  {
    id: "demo-chat-1",
    person: demoPeople[0],
    preview: "That little cafe you mentioned?",
    time: "2m",
    unread: true,
    messages: [
      { id: "dm-1", from: "them", text: "Hey! How was your weekend?" },
      { id: "dm-2", from: "me", text: "Really good, finally got outside for a bit." },
      { id: "dm-3", from: "them", text: "That little cafe you mentioned?" }
    ]
  },
  {
    id: "demo-chat-2",
    person: demoPeople[1],
    preview: "Sent you the photos 📸",
    time: "26m",
    unread: false,
    messages: [{ id: "dm-4", from: "them", text: "Sent you the photos 📸" }]
  },
  {
    id: "demo-chat-3",
    person: demoPeople[3],
    preview: "You: let's do it!",
    time: "1h",
    unread: false,
    messages: [{ id: "dm-5", from: "me", text: "You: let's do it!" }]
  }
];

export function formatCount(count: number) {
  return count >= 1000 ? `${(count / 1000).toFixed(1)}k` : String(count);
}

export function formatRelativeTime(value: string) {
  const elapsedMinutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60_000));
  if (elapsedMinutes < 1) return "just now";
  if (elapsedMinutes < 60) return `${elapsedMinutes} min ago`;
  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (elapsedHours < 24) return `${elapsedHours} hr ago`;
  const elapsedDays = Math.floor(elapsedHours / 24);
  return `${elapsedDays} day${elapsedDays === 1 ? "" : "s"} ago`;
}

export function mapProfile(profile: ProfileRow): Person {
  return {
    id: profile.id,
    handle: profile.username,
    name: profile.display_name,
    bio: profile.bio || "",
    avatar: profile.avatar_url || DEFAULT_AVATAR,
    website: profile.website,
    isPrivate: profile.is_private
  };
}

export function normalizeJoinedProfile<T>(value: T | T[] | null | undefined): T | undefined {
  if (!value) return undefined;
  return Array.isArray(value) ? value[0] : value;
}

export function validateAvatarFile(file: File): string | null {
  if (!ALLOWED_AVATAR_TYPES.includes(file.type as (typeof ALLOWED_AVATAR_TYPES)[number])) {
    return "Choose a JPG, PNG, WebP, or AVIF image.";
  }
  if (file.size > MAX_AVATAR_BYTES) {
    return "Image must be smaller than 2 MB.";
  }
  return null;
}
