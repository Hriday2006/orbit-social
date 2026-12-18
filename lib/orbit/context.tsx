"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createClient as createSupabaseClient } from "@/lib/supabase/client";
import { Upload as TusUpload } from "tus-js-client";
import {
  DEFAULT_AVATAR,
  DEFAULT_USER_SETTINGS,
  demoPeople,
  demoUser,
  formatRelativeTime,
  initialChats,
  mapProfile,
  normalizeJoinedProfile,
  starterPostComments,
  starterPosts,
  starterReels,
  starterStories,
  type Chat,
  type ChatMessage,
  type HiddenWordEntry,
  type MutedAccount,
  type OrbitNotification,
  type Person,
  type Post,
  type ProfileRow,
  type Reel,
  type ReelComment,
  type SearchType,
  type ShareTarget,
  type SharedPostPreview,
  type SharedReelPreview,
  type Story,
  type UserSettings
} from "./types";

type PostCommentItem = {
  id: string;
  name: string;
  body: string;
  gifUrl?: string | null;
};

type SaveProfilePayload = {
  name: string;
  handle: string;
  bio: string;
  website: string;
  isPrivate: boolean;
  avatar: string;
  avatarFile?: File | null;
  removePhoto?: boolean;
};

type StoryViewerState = {
  stories: Story[];
  index: number;
} | null;

type OrbitContextValue = {
  supabaseConfigured: boolean;
  authLoading: boolean;
  currentUser: Person;
  darkMode: boolean;
  setDarkMode: (value: boolean | ((prev: boolean) => boolean)) => void;
  posts: Post[];
  postsLoading: boolean;
  postComments: Record<string, PostCommentItem[]>;
  reels: Reel[];
  reelsLoading: boolean;
  hasMoreReels: boolean;
  loadMoreReels: () => Promise<void>;
  stories: Story[];
  storiesLoading: boolean;
  seenStoryIds: string[];
  markStorySeen: (storyId: string) => void;
  storyViewer: StoryViewerState;
  openStoryViewer: (storiesToView: Story[], startIndex?: number) => void;
  setStoryViewerIndex: (index: number) => void;
  closeStoryViewer: () => void;
  allStoriesOpen: boolean;
  setAllStoriesOpen: (open: boolean) => void;
  addStoryModalOpen: boolean;
  setAddStoryModalOpen: (open: boolean) => void;
  createStory: (payload: { file: File; caption: string }) => Promise<boolean>;
  findPeopleOpen: boolean;
  setFindPeopleOpen: (open: boolean) => void;
  chats: Chat[];
  chatsLoading: boolean;
  notifications: OrbitNotification[];
  following: string[];
  followRequests: string[];
  incomingFollowRequests: Person[];
  followCounts: { followers: number; following: number; posts: number };
  suggestedPeople: Person[];
  recentSearches: string[];
  search: string;
  setSearch: (value: string) => void;
  searchType: SearchType;
  setSearchType: (value: SearchType) => void;
  toast: string;
  flash: (message: string) => void;
  storyOpen: Person | null;
  setStoryOpen: (person: Person | null) => void;
  editingProfile: boolean;
  setEditingProfile: (open: boolean) => void;
  profileBusy: boolean;
  uploadFile: File | null;
  setUploadFile: (file: File | null) => void;
  isFollowingUser: (handle: string) => boolean;
  isFollowRequested: (handle: string) => boolean;
  followLabel: (handle: string) => string;
  toggleLike: (id: string) => Promise<void>;
  toggleSave: (id: string) => Promise<void>;
  publishPost: (payload: { text: string; file?: File | null; feeling?: string | null; gifUrl?: string | null }) => Promise<boolean>;
  submitPostComment: (postId: string, text: string, gifUrl?: string | null) => Promise<boolean>;
  toggleReelLike: (id: string) => Promise<void>;
  toggleReelSave: (id: string) => Promise<void>;
  submitReelComment: (reelId: string, text: string, parentId?: string | null, gifUrl?: string | null) => Promise<boolean>;
  toggleCommentLike: (reelId: string, comment: ReelComment) => Promise<void>;
  editReelComment: (reelId: string, comment: ReelComment) => Promise<void>;
  deleteReelComment: (reelId: string, comment: ReelComment) => Promise<void>;
  editReel: (reel: Reel) => Promise<void>;
  deleteReel: (reel: Reel) => Promise<void>;
  reportReel: (reel: Reel) => Promise<void>;
  blockReelAuthor: (reel: Reel) => Promise<void>;
  publishReel: (payload: {
    file: File;
    thumbnailFile: File | null;
    caption: string;
    hashtags: string[];
    unlockAt: string | null;
    onProgress: (pct: number) => void;
  }) => Promise<boolean>;
  toggleFollow: (handle: string, targetPerson?: Person) => Promise<void>;
  respondToFollowRequest: (follower: Person, status: "accepted" | "rejected") => Promise<void>;
  markNotificationsRead: () => Promise<void>;
  saveRecentSearch: (value: string) => Promise<void>;
  clearRecentSearches: () => Promise<void>;
  sendMessage: (chatId: string, text: string, options?: { mediaUrl?: string | null }) => Promise<boolean>;
  replyToStory: (person: Person, text: string, mediaUrl?: string | null, storyCaption?: string) => Promise<boolean>;
  markConversationRead: (chatId: string) => Promise<void>;
  removeChatFromInbox: (chatId: string) => Promise<boolean>;
  searchPeopleForInbox: (query: string) => Promise<Person[]>;
  startConversationWithUser: (target: Person) => Promise<string | null>;
  saveProfile: (payload: SaveProfilePayload) => Promise<boolean>;
  fetchPostById: (id: string) => Promise<Post | null>;
  fetchReelById: (id: string) => Promise<Reel | null>;
  fetchProfileByUsername: (username: string) => Promise<{
    person: Person | null;
    followers: number;
    following: number;
    posts: number;
    userPosts: Post[];
    userReels: Reel[];
  }>;
  logOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  copyLink: (url?: string, label?: string) => void;
  shareTarget: ShareTarget | null;
  openShareSheet: (target: ShareTarget) => void;
  closeShareSheet: () => void;
  sendShareToRecipients: (target: ShareTarget, recipients: Person[], note: string) => Promise<boolean>;
  copyShareTargetLink: (target: ShareTarget) => void;
  shareTargetToOtherApps: (target: ShareTarget) => Promise<void>;
  sharePost: (post: Post) => Promise<void>;
  shareReel: (reel: Reel) => Promise<void>;
  userSettings: UserSettings;
  settingsLoading: boolean;
  updateSettings: (patch: Partial<UserSettings>) => Promise<boolean>;
  blockedUsers: Person[];
  blockUser: (person: Person) => Promise<boolean>;
  unblockUser: (person: Person) => Promise<boolean>;
  mutedUsers: MutedAccount[];
  muteUser: (person: Person, opts?: { mutePosts?: boolean; muteStories?: boolean }) => Promise<boolean>;
  unmuteUser: (person: Person) => Promise<boolean>;
  closeFriends: Person[];
  toggleCloseFriend: (person: Person) => Promise<boolean>;
  restrictedUsers: Person[];
  toggleRestrictUser: (person: Person) => Promise<boolean>;
  hiddenWords: HiddenWordEntry[];
  addHiddenWord: (word: string, opts?: { hideComments?: boolean; hideMessages?: boolean }) => Promise<boolean>;
  removeHiddenWord: (id: string) => Promise<boolean>;
  toggleHiddenWordScope: (entry: HiddenWordEntry, field: "hideComments" | "hideMessages") => Promise<boolean>;
  containsHiddenWord: (text: string, target: "comments" | "messages") => boolean;
  reportModalOpen: boolean;
  setReportModalOpen: (open: boolean) => void;
  submitProblemReport: (reason: string) => Promise<boolean>;
  changePassword: (newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  fetchArchivedStories: () => Promise<Story[]>;
};

const OrbitContext = createContext<OrbitContextValue | null>(null);

function toInitialPostComments(): Record<string, PostCommentItem[]> {
  return Object.fromEntries(
    Object.entries(starterPostComments).map(([postId, entries]) => [
      postId,
      entries.map((entry, idx) => {
        const colonIdx = entry.indexOf(":");
        if (colonIdx > 0) {
          return {
            id: `${postId}-c-${idx}`,
            name: entry.slice(0, colonIdx).trim(),
            body: entry.slice(colonIdx + 1).trim()
          };
        }
        return { id: `${postId}-c-${idx}`, name: "Orbit member", body: entry };
      })
    ])
  );
}

export function OrbitProvider({
  authenticatedUser,
  supabaseConfigured,
  profiles = [],
  initialError = "",
  children
}: {
  authenticatedUser: Person | null;
  supabaseConfigured: boolean;
  profiles?: Person[];
  initialError?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const supabase = useMemo(() => createSupabaseClient(true), []);
  const [authLoading, setAuthLoading] = useState(supabaseConfigured && !authenticatedUser);
  const [currentUser, setCurrentUser] = useState<Person>(authenticatedUser || demoUser);
  const [darkMode, setDarkMode] = useState(false);
  const [themeReady, setThemeReady] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileBusy, setProfileBusy] = useState(false);
  const [posts, setPosts] = useState<Post[]>(supabaseConfigured ? [] : starterPosts);
  const [postsLoading, setPostsLoading] = useState(supabaseConfigured);
  const [postComments, setPostComments] = useState<Record<string, PostCommentItem[]>>(
    supabaseConfigured ? {} : toInitialPostComments()
  );
  const [reels, setReels] = useState<Reel[]>(supabaseConfigured ? [] : starterReels);
  const [reelsLoading, setReelsLoading] = useState(supabaseConfigured);
  const [hasMoreReels, setHasMoreReels] = useState(!supabaseConfigured);
  const [stories, setStories] = useState<Story[]>(supabaseConfigured ? [] : starterStories);
  const [storiesLoading, setStoriesLoading] = useState(supabaseConfigured);
  const [seenStoryIds, setSeenStoryIds] = useState<string[]>(supabaseConfigured ? [] : ["demo-story-3"]);
  const [storyViewer, setStoryViewer] = useState<StoryViewerState>(null);
  const [allStoriesOpen, setAllStoriesOpen] = useState(false);
  const [addStoryModalOpen, setAddStoryModalOpen] = useState(false);
  const [findPeopleOpen, setFindPeopleOpen] = useState(false);
  const [shareTarget, setShareTarget] = useState<ShareTarget | null>(null);
  const [chats, setChats] = useState<Chat[]>(supabaseConfigured ? [] : initialChats);
  const [chatsLoading, setChatsLoading] = useState(supabaseConfigured);
  const [notifications, setNotifications] = useState<OrbitNotification[]>([]);
  const [following, setFollowing] = useState<string[]>([]);
  const [followRequests, setFollowRequests] = useState<string[]>([]);
  const [incomingFollowRequests, setIncomingFollowRequests] = useState<Person[]>([]);
  const [followCounts, setFollowCounts] = useState(
    supabaseConfigured ? { followers: 0, following: 0, posts: 0 } : { followers: 248, following: 193, posts: 1 }
  );
  const [suggestedPeople, setSuggestedPeople] = useState<Person[]>(
    profiles.length || supabaseConfigured ? profiles : demoPeople
  );
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [searchType, setSearchType] = useState<SearchType>("All");
  const [toast, setToast] = useState(initialError);
  const [storyOpen, setStoryOpen] = useState<Person | null>(null);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [userSettings, setUserSettings] = useState<UserSettings>(DEFAULT_USER_SETTINGS);
  const [settingsLoading, setSettingsLoading] = useState(supabaseConfigured);
  const [blockedUsers, setBlockedUsers] = useState<Person[]>([]);
  const [mutedUsers, setMutedUsers] = useState<MutedAccount[]>([]);
  const [closeFriends, setCloseFriends] = useState<Person[]>([]);
  const [restrictedUsers, setRestrictedUsers] = useState<Person[]>([]);
  const [hiddenWords, setHiddenWords] = useState<HiddenWordEntry[]>([]);
  const [reportModalOpen, setReportModalOpen] = useState(false);

  const reelOffsetRef = useRef(0);
  const reelLoadingRef = useRef(false);
  const hasMoreReelsRef = useRef(!supabaseConfigured);
  const toastTimerRef = useRef<number | null>(null);

  const flash = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(""), 2600);
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => {
      const savedMode = window.localStorage.getItem("orbit-theme-mode");
      const legacy = window.localStorage.getItem("orbit-theme");
      const mode =
        savedMode === "dark" || savedMode === "light" || savedMode === "system"
          ? savedMode
          : legacy === "dark" || legacy === "light"
            ? legacy
            : "system";
      const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
      setDarkMode(mode === "system" ? prefersDark : mode === "dark");
      setUserSettings((prev) => ({ ...prev, appearance: mode }));
      setThemeReady(true);
    });
  }, []);

  useEffect(() => {
    if (!supabaseConfigured || !supabase) {
      return;
    }
    let active = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setAuthLoading(false);
      if (!data.session && pathname !== "/login" && pathname !== "/reset-password") {
        const nextQuery = pathname && pathname !== "/" ? `?next=${encodeURIComponent(pathname)}` : "";
        router.replace(`/login${nextQuery}`);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setAuthLoading(false);
      if (!session && pathname !== "/login" && pathname !== "/reset-password") {
        const nextQuery = pathname && pathname !== "/" ? `?next=${encodeURIComponent(pathname)}` : "";
        router.replace(`/login${nextQuery}`);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [pathname, router, supabase, supabaseConfigured]);

  useEffect(() => {
    if (!themeReady) return;
    document.documentElement.dataset.theme = darkMode ? "dark" : "light";
    document.documentElement.dataset.themeMode = userSettings.appearance;
    window.localStorage.setItem("orbit-theme", darkMode ? "dark" : "light");
    window.localStorage.setItem("orbit-theme-mode", userSettings.appearance);
  }, [darkMode, themeReady, userSettings.appearance]);

  useEffect(() => {
    if (userSettings.appearance !== "system" || typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (event: MediaQueryListEvent) => setDarkMode(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [userSettings.appearance]);

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = userSettings.reducedMotion ? "true" : "false";
    document.documentElement.dataset.highContrast = userSettings.highContrast ? "true" : "false";
    document.documentElement.lang = userSettings.language || "en";
  }, [userSettings.highContrast, userSettings.language, userSettings.reducedMotion]);

  const markStorySeen = useCallback((storyId: string) => {
    setSeenStoryIds((ids) => (ids.includes(storyId) ? ids : [...ids, storyId]));
  }, []);

  const openStoryViewer = useCallback(
    (storiesToView: Story[], startIndex = 0) => {
      if (!storiesToView.length) return;
      const safeIndex = Math.max(0, Math.min(startIndex, storiesToView.length - 1));
      setStoryViewer({ stories: storiesToView, index: safeIndex });
      markStorySeen(storiesToView[safeIndex].id);
    },
    [markStorySeen]
  );

  const setStoryViewerIndex = useCallback(
    (index: number) => {
      setStoryViewer((prev) => {
        if (!prev) return null;
        if (index < 0 || index >= prev.stories.length) return null;
        markStorySeen(prev.stories[index].id);
        return { ...prev, index };
      });
    },
    [markStorySeen]
  );

  const closeStoryViewer = useCallback(() => {
    setStoryViewer(null);
  }, []);

  const mapReelRow = useCallback(async (row: Record<string, unknown>): Promise<Reel> => {
    const profile = normalizeJoinedProfile(row.profiles as ProfileRow | ProfileRow[] | null | undefined);
    let videoUrl = "";
    let posterUrl: string | undefined;

    if (supabase && typeof row.video_path === "string") {
      const { data: video, error: videoError } = await supabase.storage.from("reels").createSignedUrl(row.video_path, 3600);
      if (videoError) throw videoError;
      videoUrl = video.signedUrl;
      if (typeof row.thumbnail_path === "string" && row.thumbnail_path) {
        const { data: poster, error: posterError } = await supabase.storage.from("thumbnails").createSignedUrl(row.thumbnail_path, 3600);
        if (posterError) throw posterError;
        posterUrl = poster.signedUrl;
      }
    }

    const reelLikes = (row.reel_likes as Array<{ user_id: string }> | undefined) || [];
    const savedReels = (row.saved_reels as Array<{ user_id: string }> | undefined) || [];
    const rawComments = (row.comments as Array<Record<string, unknown>> | undefined) || [];

    return {
      id: String(row.id),
      person: profile ? mapProfile(profile) : { ...demoUser, id: String(row.user_id) },
      caption: String(row.caption || ""),
      video: videoUrl,
      poster: posterUrl,
      videoPath: typeof row.video_path === "string" ? row.video_path : undefined,
      thumbnailPath: typeof row.thumbnail_path === "string" ? row.thumbnail_path : null,
      hashtags: (row.hashtags as string[] | undefined) || [],
      unlockAt: typeof row.unlock_at === "string" ? row.unlock_at : null,
      likes: reelLikes.length,
      liked: reelLikes.some((like) => like.user_id === currentUser.id),
      saved: savedReels.some((saved) => saved.user_id === currentUser.id),
      comments: rawComments.map((comment) => {
        const authorProfile = normalizeJoinedProfile(
          comment.profiles as { username: string; display_name: string } | Array<{ username: string; display_name: string }> | null | undefined
        );
        const commentLikes = (comment.comment_likes as Array<{ user_id: string }> | undefined) || [];
        return {
          id: String(comment.id),
          userId: typeof comment.user_id === "string" ? comment.user_id : undefined,
          name: authorProfile?.display_name || authorProfile?.username || "Orbit member",
          body: String(comment.body || ""),
          gifUrl: typeof comment.gif_url === "string" ? comment.gif_url : null,
          parentId: typeof comment.parent_id === "string" ? comment.parent_id : null,
          likes: commentLikes.length,
          liked: commentLikes.some((like) => like.user_id === currentUser.id)
        };
      })
    };
  }, [currentUser.id, supabase]);

  const mapPostRow = useCallback(async (row: Record<string, unknown>): Promise<{ post: Post; comments: PostCommentItem[] }> => {
    const profile = normalizeJoinedProfile(row.profiles as ProfileRow | ProfileRow[] | null | undefined);
    const postLikes = (row.post_likes as Array<{ user_id: string }> | undefined) || [];
    const savedPosts = (row.saved_posts as Array<{ user_id: string }> | undefined) || [];
    const rawComments = (row.comments as Array<Record<string, unknown>> | undefined) || [];
    const hashtags = (row.hashtags as string[] | undefined) || [];
    const mediaPath = typeof row.media_path === "string" ? row.media_path : null;
    const rawMediaType = row.media_type === "video" || row.media_type === "image" ? row.media_type : null;
    const feeling = typeof row.feeling === "string" && row.feeling ? row.feeling : null;
    const postGifUrl = typeof row.gif_url === "string" && row.gif_url ? row.gif_url : null;

    let imageUrl: string | undefined;
    let videoUrl: string | undefined;
    if (supabase && mediaPath) {
      const { data: mediaSigned, error: mediaError } = await supabase.storage.from("post-media").createSignedUrl(mediaPath, 3600);
      if (!mediaError && mediaSigned?.signedUrl) {
        if (rawMediaType === "video") videoUrl = mediaSigned.signedUrl;
        else imageUrl = mediaSigned.signedUrl;
      }
    }
    if (!imageUrl && !videoUrl && postGifUrl) {
      imageUrl = postGifUrl;
    }

    return {
      post: {
        id: String(row.id),
        person: profile ? mapProfile(profile) : { ...demoUser, id: String(row.user_id) },
        time: formatRelativeTime(String(row.created_at)),
        text: String(row.body || ""),
        image: imageUrl,
        video: videoUrl,
        gifUrl: postGifUrl,
        mediaPath,
        mediaType: rawMediaType,
        feeling,
        likes: postLikes.length,
        comments: rawComments.length,
        liked: postLikes.some((like) => like.user_id === currentUser.id),
        saved: savedPosts.some((saved) => saved.user_id === currentUser.id),
        tag: hashtags[0],
        hashtags
      },
      comments: rawComments.map((comment) => {
        const authorProfile = normalizeJoinedProfile(
          comment.profiles as { display_name: string; username: string } | Array<{ display_name: string; username: string }> | null | undefined
        );
        return {
          id: String(comment.id),
          name: authorProfile?.display_name || authorProfile?.username || "Orbit member",
          body: String(comment.body || ""),
          gifUrl: typeof comment.gif_url === "string" ? comment.gif_url : null
        };
      })
    };
  }, [currentUser.id, supabase]);

  const loadStories = useCallback(async () => {
    if (!supabase || !supabaseConfigured || !currentUser.id) return;
    setStoriesLoading(true);
    try {
      const nowIso = new Date().toISOString();
      const { data, error } = await supabase
        .from("stories")
        .select("id, user_id, media_path, media_type, caption, created_at, expires_at, profiles!stories_user_id_fkey(id, username, display_name, bio, avatar_url, website, is_private)")
        .gt("expires_at", nowIso)
        .order("created_at", { ascending: false })
        .limit(30);
      if (error) throw error;

      const mapped = await Promise.all(
        (data || []).map(async (row) => {
          const profile = normalizeJoinedProfile(row.profiles as ProfileRow | ProfileRow[] | null | undefined);
          const { data: signed, error: signErr } = await supabase.storage.from("stories").createSignedUrl(row.media_path, 3600);
          if (signErr || !signed?.signedUrl) return null;
          return {
            id: row.id,
            person: profile ? mapProfile(profile) : { ...demoUser, id: row.user_id },
            mediaUrl: signed.signedUrl,
            mediaType: row.media_type === "video" ? ("video" as const) : ("image" as const),
            caption: row.caption || "",
            createdAt: row.created_at,
            expiresAt: row.expires_at
          } satisfies Story;
        })
      );
      setStories(mapped.filter((item): item is Story => item !== null));
    } catch (error) {
      console.error("Could not load stories.", error);
    } finally {
      setStoriesLoading(false);
    }
  }, [currentUser.id, supabase, supabaseConfigured]);

  const loadReels = useCallback(async (append: boolean) => {
    if (!supabase || !supabaseConfigured || !currentUser.id || reelLoadingRef.current || (append && !hasMoreReelsRef.current)) return;
    reelLoadingRef.current = true;
    if (!append) setReelsLoading(true);
    try {
      const offset = append ? reelOffsetRef.current : 0;
      const { data, error } = await supabase
        .from("reels")
        .select("id, user_id, caption, video_path, thumbnail_path, hashtags, unlock_at, created_at, profiles!reels_user_id_fkey(id, username, display_name, bio, avatar_url, website, is_private), reel_likes(user_id), saved_reels(user_id), comments(id, user_id, body, gif_url, parent_id, created_at, profiles!comments_user_id_fkey(username, display_name), comment_likes(user_id))")
        .order("created_at", { ascending: false })
        .range(offset, offset + 19);
      if (error) throw error;
      const rows = (data || []) as Array<Record<string, unknown>>;
      const mapped = await Promise.all(rows.map((row) => mapReelRow(row)));
      if (append) {
        setReels((items) => {
          const existingIds = new Set(items.map((item) => item.id));
          return [...items, ...mapped.filter((item) => !existingIds.has(item.id))];
        });
      } else {
        setReels(mapped);
      }
      reelOffsetRef.current = offset + rows.length;
      hasMoreReelsRef.current = rows.length === 20;
      setHasMoreReels(hasMoreReelsRef.current);
    } catch (error) {
      console.error("Could not load reels.", error);
      flash(error instanceof Error ? `Could not load reels: ${error.message}` : "Could not load reels.");
    } finally {
      reelLoadingRef.current = false;
      setReelsLoading(false);
    }
  }, [currentUser.id, flash, mapReelRow, supabase, supabaseConfigured]);

  const loadPosts = useCallback(async () => {
    if (!supabase || !supabaseConfigured || !currentUser.id) return;
    try {
      const { data, error } = await supabase
        .from("posts")
        .select("id, user_id, body, media_path, media_type, gif_url, feeling, hashtags, created_at, profiles!posts_user_id_fkey(id, username, display_name, bio, avatar_url, website, is_private), post_likes(user_id), saved_posts(user_id), comments(id, body, gif_url, profiles!comments_user_id_fkey(display_name, username))")
        .order("created_at", { ascending: false })
        .range(0, 49);
      if (error) throw error;
      const rows = (data || []) as Array<Record<string, unknown>>;
      const mapped = await Promise.all(rows.map((row) => mapPostRow(row)));
      setPosts(mapped.map((item) => item.post));
      setPostComments(Object.fromEntries(mapped.map((item) => [item.post.id, item.comments])));
    } catch (error) {
      console.error("Could not load posts.", error);
      flash(error instanceof Error ? `Could not load posts: ${error.message}` : "Could not load posts.");
    } finally {
      setPostsLoading(false);
    }
  }, [currentUser.id, flash, mapPostRow, supabase, supabaseConfigured]);

  const loadNotifications = useCallback(async () => {
    if (!supabase || !currentUser.id || !supabaseConfigured) return;
    try {
      const { data, error } = await supabase
        .from("notifications")
        .select("id, kind, created_at, read_at, profiles!notifications_actor_id_fkey(id, username, display_name, bio, avatar_url, website, is_private)")
        .eq("user_id", currentUser.id)
        .order("created_at", { ascending: false })
        .limit(40);
      if (error) throw error;
      const notificationText: Record<string, string> = {
        follow: "started following you.",
        like_reel: "liked your reel.",
        comment_reel: "commented on your reel.",
        reply_comment: "replied to your comment.",
        like_comment: "liked your comment.",
        like_post: "liked your post.",
        comment_post: "commented on your post."
      };
      setNotifications(
        (data || []).map((row) => {
          const profile = normalizeJoinedProfile(row.profiles as ProfileRow | ProfileRow[] | null | undefined);
          return {
            id: row.id,
            person: profile ? mapProfile(profile) : { ...demoUser, name: "Orbit member" },
            text: notificationText[row.kind] || "interacted with your content.",
            time: formatRelativeTime(row.created_at),
            kind: row.kind,
            readAt: row.read_at
          };
        })
      );
    } catch (error) {
      console.error("Could not load notifications.", error);
      flash(error instanceof Error ? `Could not load notifications: ${error.message}` : "Could not load notifications.");
    }
  }, [currentUser.id, flash, supabase, supabaseConfigured]);

  const loadChats = useCallback(async () => {
    if (!supabase || !currentUser.id || !supabaseConfigured) return [];
    try {
      const { data, error } = await supabase
        .from("conversations")
        .select("id, created_at, conversation_members!inner(user_id, profiles!conversation_members_user_id_fkey(id, username, display_name, bio, avatar_url, website, is_private)), messages(id, sender_id, body, message_type, media_url, shared_post_id, shared_reel_id, created_at, read_at)")
        .order("created_at", { ascending: false });
      if (error) throw error;

      const sharedPostIds = Array.from(
        new Set(
          (data || []).flatMap((row) =>
            (row.messages || [])
              .map((message) => (message as { shared_post_id?: string | null }).shared_post_id)
              .filter((id): id is string => typeof id === "string" && id.length > 0)
          )
        )
      );
      const sharedReelIds = Array.from(
        new Set(
          (data || []).flatMap((row) =>
            (row.messages || [])
              .map((message) => (message as { shared_reel_id?: string | null }).shared_reel_id)
              .filter((id): id is string => typeof id === "string" && id.length > 0)
          )
        )
      );

      const sharedPostMap = new Map<string, SharedPostPreview>();
      if (sharedPostIds.length) {
        const { data: postRows } = await supabase
          .from("posts")
          .select("id, body, media_path, media_type, gif_url, feeling, profiles!posts_user_id_fkey(id, username, display_name, bio, avatar_url, website, is_private)")
          .in("id", sharedPostIds);
        const mediaPaths = (postRows || [])
          .map((postRow) => postRow.media_path)
          .filter((path): path is string => typeof path === "string" && path.length > 0);
        const signedMediaMap = new Map<string, string>();
        if (mediaPaths.length) {
          const { data: signedList } = await supabase.storage.from("post-media").createSignedUrls(mediaPaths, 3600);
          for (const entry of signedList || []) {
            if (entry.path && entry.signedUrl) signedMediaMap.set(entry.path, entry.signedUrl);
          }
        }
        for (const postRow of postRows || []) {
          const author = normalizeJoinedProfile(postRow.profiles as ProfileRow | ProfileRow[] | null | undefined);
          const signedUrl = postRow.media_path ? signedMediaMap.get(postRow.media_path) : undefined;
          const gifFallback = (postRow as { gif_url?: string | null }).gif_url || undefined;
          sharedPostMap.set(postRow.id, {
            id: postRow.id,
            authorName: author?.display_name || "Orbit member",
            authorHandle: author?.username || "orbitmember",
            authorAvatar: author?.avatar_url || DEFAULT_AVATAR,
            text: postRow.body || "",
            mediaUrl: signedUrl || gifFallback,
            mediaType: postRow.media_type === "video" ? "video" : signedUrl || gifFallback ? "image" : null,
            feeling: postRow.feeling || null
          });
        }
      }

      const sharedReelMap = new Map<string, SharedReelPreview>();
      if (sharedReelIds.length) {
        const { data: reelRows } = await supabase
          .from("reels")
          .select("id, caption, thumbnail_path, profiles!reels_user_id_fkey(id, username, display_name, bio, avatar_url, website, is_private)")
          .in("id", sharedReelIds);
        const thumbPaths = (reelRows || [])
          .map((reelRow) => reelRow.thumbnail_path)
          .filter((path): path is string => typeof path === "string" && path.length > 0);
        const signedThumbMap = new Map<string, string>();
        if (thumbPaths.length) {
          const { data: signedThumbs } = await supabase.storage.from("thumbnails").createSignedUrls(thumbPaths, 3600);
          for (const entry of signedThumbs || []) {
            if (entry.path && entry.signedUrl) signedThumbMap.set(entry.path, entry.signedUrl);
          }
        }
        for (const reelRow of reelRows || []) {
          const author = normalizeJoinedProfile(reelRow.profiles as ProfileRow | ProfileRow[] | null | undefined);
          sharedReelMap.set(reelRow.id, {
            id: reelRow.id,
            authorName: author?.display_name || "Orbit member",
            authorHandle: author?.username || "orbitmember",
            authorAvatar: author?.avatar_url || DEFAULT_AVATAR,
            caption: reelRow.caption || "",
            posterUrl: reelRow.thumbnail_path ? signedThumbMap.get(reelRow.thumbnail_path) : undefined
          });
        }
      }

      const seenIds = new Set<string>();
      const mappedWithSort: Array<{ sortKey: string; chat: Chat }> = [];
      for (const row of data || []) {
        if (seenIds.has(row.id)) continue;
        seenIds.add(row.id);
        const otherMember = row.conversation_members?.find((member) => member.user_id !== currentUser.id);
        const profile = normalizeJoinedProfile(otherMember?.profiles as ProfileRow | ProfileRow[] | null | undefined);
        const messages: ChatMessage[] = (row.messages || [])
          .slice()
          .sort((left, right) => left.created_at.localeCompare(right.created_at))
          .map((rawMessage) => {
            const msg = rawMessage as {
              id: string;
              sender_id: string;
              body: string;
              message_type?: string | null;
              media_url?: string | null;
              shared_post_id?: string | null;
              shared_reel_id?: string | null;
              created_at: string;
              read_at?: string | null;
            };
            const msgType: ChatMessage["messageType"] =
              msg.message_type === "post_share"
                ? "post_share"
                : msg.message_type === "reel_share"
                  ? "reel_share"
                  : msg.message_type === "gif"
                    ? "gif"
                    : "text";
            return {
              id: msg.id,
              from: msg.sender_id === currentUser.id ? ("me" as const) : ("them" as const),
              text: msg.body || "",
              createdAt: msg.created_at,
              messageType: msgType,
              mediaUrl: msg.media_url || null,
              sharedPostId: msg.shared_post_id || null,
              sharedReelId: msg.shared_reel_id || null,
              sharedPost:
                msgType === "post_share" && msg.shared_post_id
                  ? sharedPostMap.get(msg.shared_post_id) || null
                  : null,
              sharedReel:
                msgType === "reel_share" && msg.shared_reel_id
                  ? sharedReelMap.get(msg.shared_reel_id) || null
                  : null
            };
          });
        const latest = messages[messages.length - 1];
        const preview =
          latest?.messageType === "post_share"
            ? "Sent a post"
            : latest?.messageType === "reel_share"
              ? "Sent a reel"
              : latest?.messageType === "gif"
                ? "Sent a GIF"
                : latest?.text || "Start a conversation";
        mappedWithSort.push({
          sortKey: latest?.createdAt || row.created_at,
          chat: {
            id: row.id,
            person: profile ? mapProfile(profile) : { ...demoUser, name: "Orbit member", handle: "orbitmember" },
            preview,
            time: latest?.createdAt ? formatRelativeTime(latest.createdAt) : formatRelativeTime(row.created_at),
            unread: (row.messages || []).some((message) => message.sender_id !== currentUser.id && !message.read_at),
            messages
          }
        });
      }
      mappedWithSort.sort((a, b) => b.sortKey.localeCompare(a.sortKey));
      const mapped = mappedWithSort.map((entry) => entry.chat);
      setChats(mapped);
      return mapped;
    } catch (error) {
      console.error("Could not load messages.", error);
      flash(error instanceof Error ? `Could not load messages: ${error.message}` : "Could not load messages.");
      return [];
    } finally {
      setChatsLoading(false);
    }
  }, [currentUser.id, flash, supabase, supabaseConfigured]);

  const loadFollowData = useCallback(async () => {
    if (!supabase || !currentUser.id || !supabaseConfigured) return;
    try {
      const [followersResult, followingResult, pendingResult, incomingResult, postCountResult] = await Promise.all([
        supabase.from("follows").select("follower_id", { count: "exact", head: true }).eq("following_id", currentUser.id).eq("status", "accepted"),
        supabase.from("follows").select("following_id, status, profiles!follows_following_id_fkey(username)").eq("follower_id", currentUser.id),
        supabase.from("follows").select("following_id, profiles!follows_following_id_fkey(username)").eq("follower_id", currentUser.id).eq("status", "pending"),
        supabase.from("follows").select("follower_id, profiles!follows_follower_id_fkey(id, username, display_name, bio, avatar_url, website, is_private)").eq("following_id", currentUser.id).eq("status", "pending"),
        supabase.from("posts").select("id", { count: "exact", head: true }).eq("user_id", currentUser.id)
      ]);
      for (const result of [followersResult, followingResult, pendingResult, incomingResult, postCountResult]) {
        if (result.error) throw result.error;
      }
      const accepted = (followingResult.data || []).filter((row) => row.status === "accepted");
      setFollowing(
        accepted
          .map((row) => normalizeJoinedProfile(row.profiles as { username: string } | Array<{ username: string }> | null | undefined)?.username)
          .filter((handle): handle is string => Boolean(handle))
      );
      setFollowRequests(
        (pendingResult.data || [])
          .map((row) => normalizeJoinedProfile(row.profiles as { username: string } | Array<{ username: string }> | null | undefined)?.username)
          .filter((handle): handle is string => Boolean(handle))
      );
      setIncomingFollowRequests(
        (incomingResult.data || [])
          .map((row) => normalizeJoinedProfile(row.profiles as ProfileRow | ProfileRow[] | null | undefined))
          .filter((profile): profile is ProfileRow => Boolean(profile))
          .map(mapProfile)
      );
      setFollowCounts({
        followers: followersResult.count || 0,
        following: accepted.length,
        posts: postCountResult.count || 0
      });
    } catch (error) {
      console.error("Could not load follow counts.", error);
      flash(error instanceof Error ? `Could not load profile counts: ${error.message}` : "Could not load profile counts.");
    }
  }, [currentUser.id, flash, supabase, supabaseConfigured]);

  const loadSettingsAndSafety = useCallback(async () => {
    if (!supabase || !currentUser.id || !supabaseConfigured) {
      setSettingsLoading(false);
      return;
    }
    try {
      const [settingsRes, blocksRes, mutesRes, closeFriendsRes, restrictedRes, hiddenWordsRes] = await Promise.all([
        supabase.from("user_settings").select("*").eq("user_id", currentUser.id).maybeSingle(),
        supabase.from("blocks").select("blocked_id, profiles!blocks_blocked_id_fkey(id, username, display_name, bio, avatar_url, website, is_private)").eq("blocker_id", currentUser.id),
        supabase.from("mutes").select("muted_id, mute_posts, mute_stories, profiles!mutes_muted_id_fkey(id, username, display_name, bio, avatar_url, website, is_private)").eq("muter_id", currentUser.id),
        supabase.from("close_friends").select("friend_id, profiles!close_friends_friend_id_fkey(id, username, display_name, bio, avatar_url, website, is_private)").eq("user_id", currentUser.id),
        supabase.from("restricted_accounts").select("restricted_id, profiles!restricted_accounts_restricted_id_fkey(id, username, display_name, bio, avatar_url, website, is_private)").eq("user_id", currentUser.id),
        supabase.from("hidden_words").select("id, word, hide_comments, hide_messages").eq("user_id", currentUser.id).order("created_at", { ascending: false })
      ]);

      if (settingsRes.data) {
        const s = settingsRes.data as Record<string, unknown>;
        const appearance = (s.appearance === "light" || s.appearance === "dark" || s.appearance === "system" ? s.appearance : "system") as UserSettings["appearance"];
        const loaded: UserSettings = {
          notifyLikes: Boolean(s.notify_likes ?? true),
          notifyComments: Boolean(s.notify_comments ?? true),
          notifyFollows: Boolean(s.notify_follows ?? true),
          notifyMessages: Boolean(s.notify_messages ?? true),
          pauseAllNotifications: Boolean(s.pause_all_notifications ?? false),
          storyAudience: s.story_audience === "close_friends" ? "close_friends" : "everyone",
          allowStoryReplies: s.allow_story_replies === "followers" || s.allow_story_replies === "off" ? s.allow_story_replies : "everyone",
          archiveStories: Boolean(s.archive_stories ?? true),
          whoCanMessage: s.who_can_message === "followers" || s.who_can_message === "none" ? s.who_can_message : "everyone",
          showReadReceipts: Boolean(s.show_read_receipts ?? true),
          whoCanComment: s.who_can_comment === "followers" || s.who_can_comment === "none" ? s.who_can_comment : "everyone",
          filterHiddenWords: Boolean(s.filter_hidden_words ?? true),
          whoCanTag: s.who_can_tag === "followers" || s.who_can_tag === "none" ? s.who_can_tag : "everyone",
          whoCanMention: s.who_can_mention === "followers" || s.who_can_mention === "none" ? s.who_can_mention : "everyone",
          hideLikeCounts: Boolean(s.hide_like_counts ?? false),
          appearance,
          language: (["en", "es", "fr", "de", "hi", "ja"].includes(String(s.language)) ? String(s.language) : "en") as UserSettings["language"],
          reducedMotion: Boolean(s.reduced_motion ?? false),
          highContrast: Boolean(s.high_contrast ?? false),
          autoCaptions: Boolean(s.auto_captions ?? true)
        };
        setUserSettings(loaded);
        if (appearance === "dark") setDarkMode(true);
        else if (appearance === "light") setDarkMode(false);
      }

      const mapJoinedPerson = (row: Record<string, unknown>) => {
        const profile = normalizeJoinedProfile(row.profiles as ProfileRow | ProfileRow[] | null | undefined);
        return profile ? mapProfile(profile) : null;
      };

      if (blocksRes.data) {
        setBlockedUsers((blocksRes.data as Array<Record<string, unknown>>).map(mapJoinedPerson).filter((p): p is Person => p !== null));
      }
      if (mutesRes.data) {
        setMutedUsers(
          (mutesRes.data as Array<Record<string, unknown>>)
            .map((row) => {
              const p = mapJoinedPerson(row);
              return p ? { person: p, mutePosts: Boolean(row.mute_posts ?? true), muteStories: Boolean(row.mute_stories ?? true) } : null;
            })
            .filter((item): item is MutedAccount => item !== null)
        );
      }
      if (closeFriendsRes.data) {
        setCloseFriends((closeFriendsRes.data as Array<Record<string, unknown>>).map(mapJoinedPerson).filter((p): p is Person => p !== null));
      }
      if (restrictedRes.data) {
        setRestrictedUsers((restrictedRes.data as Array<Record<string, unknown>>).map(mapJoinedPerson).filter((p): p is Person => p !== null));
      }
      if (hiddenWordsRes.data) {
        setHiddenWords(
          (hiddenWordsRes.data as Array<Record<string, unknown>>).map((row) => ({
            id: String(row.id),
            word: String(row.word || ""),
            hideComments: Boolean(row.hide_comments ?? true),
            hideMessages: Boolean(row.hide_messages ?? true)
          }))
        );
      }
    } catch (error) {
      console.error("Could not load settings and safety lists.", error);
    } finally {
      setSettingsLoading(false);
    }
  }, [currentUser.id, supabase, supabaseConfigured]);

  useEffect(() => {
    if (!supabaseConfigured || !supabase || !currentUser.id) return;
    reelOffsetRef.current = 0;
    hasMoreReelsRef.current = true;
    void Promise.resolve().then(() =>
      Promise.all([
        loadStories(),
        loadReels(false),
        loadPosts(),
        loadNotifications(),
        loadChats(),
        loadFollowData(),
        loadSettingsAndSafety()
      ])
    );
  }, [currentUser.id, loadChats, loadFollowData, loadNotifications, loadPosts, loadReels, loadSettingsAndSafety, loadStories, supabase, supabaseConfigured]);

  useEffect(() => {
    if (!supabase || !currentUser.id || !supabaseConfigured) return;
    const load = async () => {
      const { data, error } = await supabase
        .from("recent_searches")
        .select("query")
        .eq("user_id", currentUser.id)
        .order("created_at", { ascending: false })
        .limit(8);
      if (error) {
        console.error("Could not load recent searches.", error);
        return;
      }
      setRecentSearches(Array.from(new Set((data || []).map((row) => row.query))));
    };
    void Promise.resolve().then(load);
  }, [currentUser.id, supabase, supabaseConfigured]);

  useEffect(() => {
    if (!supabase || !currentUser.id || !supabaseConfigured) return;
    const notifChannel = supabase
      .channel(`notifications:${currentUser.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${currentUser.id}`
        },
        () => {
          void Promise.resolve().then(loadNotifications);
        }
      )
      .subscribe();

    const msgChannel = supabase
      .channel(`messages:${currentUser.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "messages"
        },
        () => {
          void Promise.resolve().then(loadChats);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(notifChannel);
      void supabase.removeChannel(msgChannel);
    };
  }, [currentUser.id, loadChats, loadNotifications, supabase, supabaseConfigured]);

  const loadMoreReels = useCallback(async () => {
    await loadReels(true);
  }, [loadReels]);

  const syncAuthorAcrossState = useCallback((previousHandle: string, updatedUser: Person) => {
    const matchesUser = (person: Person) =>
      (updatedUser.id && person.id === updatedUser.id) || person.handle === previousHandle;

    setCurrentUser(updatedUser);
    setPosts((items) => items.map((post) => (matchesUser(post.person) ? { ...post, person: updatedUser } : post)));
    setStories((items) => items.map((story) => (matchesUser(story.person) ? { ...story, person: updatedUser } : story)));
    setReels((items) =>
      items.map((reel) => ({
        ...reel,
        person: matchesUser(reel.person) ? updatedUser : reel.person,
        comments: reel.comments.map((c) =>
          updatedUser.id && c.userId === updatedUser.id ? { ...c, name: updatedUser.name } : c
        )
      }))
    );
    setNotifications((items) =>
      items.map((item) => (matchesUser(item.person) ? { ...item, person: updatedUser } : item))
    );
    setChats((items) =>
      items.map((chat) => (matchesUser(chat.person) ? { ...chat, person: updatedUser } : chat))
    );
    setSuggestedPeople((items) =>
      items.map((person) => (matchesUser(person) ? updatedUser : person))
    );
  }, []);

  const saveProfile = useCallback(async (payload: SaveProfilePayload) => {
    const name = payload.name.trim();
    const handle = payload.handle.trim().replace(/^@/, "").toLowerCase();
    if (!name || !/^[a-zA-Z0-9._]{3,30}$/.test(handle)) {
      flash("Use a name and a username with 3–30 letters, numbers, dots, or underscores.");
      return false;
    }

    const updatedUser: Person = {
      ...currentUser,
      name,
      handle,
      bio: payload.bio.trim(),
      website: payload.website.trim() || null,
      isPrivate: Boolean(payload.isPrivate),
      avatar: payload.removePhoto ? DEFAULT_AVATAR : payload.avatar
    };

    setProfileBusy(true);
    try {
      if (supabaseConfigured) {
        if (!supabase || !currentUser.id) throw new Error("Your signed-in profile could not be identified.");
        let dbAvatarUrl: string | null = payload.removePhoto ? null : currentUser.avatar === DEFAULT_AVATAR ? null : currentUser.avatar;

        if (payload.removePhoto) {
          dbAvatarUrl = null;
          const { data: existingFiles } = await supabase.storage.from("avatars").list(currentUser.id, { limit: 100 });
          if (existingFiles?.length) {
            await supabase.storage
              .from("avatars")
              .remove(existingFiles.map((file) => `${currentUser.id}/${file.name}`));
          }
        } else if (payload.avatarFile) {
          const file = payload.avatarFile;
          const extension = file.type.split("/")[1]?.replace("jpeg", "jpg") || "jpg";
          const path = `${currentUser.id}/avatar-${Date.now()}.${extension}`;
          const { error: uploadError } = await supabase.storage.from("avatars").upload(path, file, {
            contentType: file.type,
            upsert: true
          });
          if (uploadError) throw uploadError;
          dbAvatarUrl = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
          updatedUser.avatar = dbAvatarUrl;
        } else if (payload.avatar.startsWith("data:")) {
          const response = await fetch(payload.avatar);
          if (!response.ok) throw new Error("The selected profile photo could not be read.");
          const image = await response.blob();
          const extension = image.type.split("/")[1]?.replace("jpeg", "jpg") || "jpg";
          const path = `${currentUser.id}/avatar-${Date.now()}.${extension}`;
          const { error: uploadError } = await supabase.storage.from("avatars").upload(path, image, {
            contentType: image.type,
            upsert: true
          });
          if (uploadError) throw uploadError;
          dbAvatarUrl = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
          updatedUser.avatar = dbAvatarUrl;
        }

        const { data: savedProfile, error } = await supabase
          .from("profiles")
          .update({
            username: handle,
            display_name: name,
            bio: updatedUser.bio || "",
            website: updatedUser.website || null,
            is_private: Boolean(updatedUser.isPrivate),
            avatar_url: dbAvatarUrl
          })
          .eq("id", currentUser.id)
          .select("id")
          .maybeSingle();

        if (error) throw error;
        if (!savedProfile) throw new Error("No profile row was updated. Check that the database migration has been applied.");
      }

      const previousHandle = currentUser.handle;
      syncAuthorAcrossState(previousHandle, updatedUser);
      setEditingProfile(false);
      flash(payload.removePhoto ? "Profile photo removed" : "Your profile has been updated");
      router.refresh();
      return true;
    } catch (error) {
      console.error("Could not save profile changes.", error);
      flash(error instanceof Error ? error.message : "Could not save your profile changes.");
      return false;
    } finally {
      setProfileBusy(false);
    }
  }, [currentUser, flash, router, supabase, supabaseConfigured, syncAuthorAcrossState]);

  const createStory = useCallback(async ({ file, caption }: { file: File; caption: string }) => {
    const mediaType: "image" | "video" = file.type.startsWith("video/") ? "video" : "image";
    const cleanCaption = caption.trim().slice(0, 300);

    if (!supabaseConfigured || !supabase || !currentUser.id) {
      const now = Date.now();
      const newStory: Story = {
        id: `demo-story-${now}`,
        person: currentUser,
        mediaUrl: URL.createObjectURL(file),
        mediaType,
        caption: cleanCaption,
        createdAt: new Date(now).toISOString(),
        expiresAt: new Date(now + 24 * 3600_000).toISOString()
      };
      setStories((items) => [newStory, ...items]);
      setAddStoryModalOpen(false);
      flash("Your story is live for 24 hours");
      return true;
    }

    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80) || (mediaType === "video" ? "story.mp4" : "story.jpg");
      const mediaPath = `${currentUser.id}/${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from("stories").upload(mediaPath, file, {
        contentType: file.type,
        cacheControl: "3600",
        upsert: true
      });
      if (uploadError) throw uploadError;

      const { data: storyRow, error: insertError } = await supabase
        .from("stories")
        .insert({
          user_id: currentUser.id,
          media_path: mediaPath,
          media_type: mediaType,
          caption: cleanCaption,
          audience: userSettings.storyAudience
        })
        .select("id, created_at, expires_at")
        .single();
      if (insertError) throw insertError;

      const { data: signed, error: signErr } = await supabase.storage.from("stories").createSignedUrl(mediaPath, 3600);
      if (signErr || !signed?.signedUrl) throw signErr || new Error("Could not load uploaded story.");

      setStories((items) => [
        {
          id: storyRow.id,
          person: currentUser,
          mediaUrl: signed.signedUrl,
          mediaType,
          caption: cleanCaption,
          createdAt: storyRow.created_at,
          expiresAt: storyRow.expires_at
        },
        ...items
      ]);
      setAddStoryModalOpen(false);
      flash("Your story is live for 24 hours");
      return true;
    } catch (error) {
      console.error("Could not publish story.", error);
      flash(error instanceof Error ? `Story upload failed: ${error.message}` : "Could not publish story.");
      return false;
    }
  }, [currentUser, flash, supabase, supabaseConfigured, userSettings.storyAudience]);

  const toggleLike = useCallback(async (id: string) => {
    const post = posts.find((item) => item.id === id);
    if (!post) return;
    const shouldLike = !post.liked;
    setPosts((items) =>
      items.map((item) =>
        item.id === id ? { ...item, liked: shouldLike, likes: Math.max(0, item.likes + (shouldLike ? 1 : -1)) } : item
      )
    );
    if (!supabaseConfigured) return;
    if (!supabase || !currentUser.id) {
      flash("Log in before liking posts.");
      return;
    }
    const result = shouldLike
      ? await supabase.from("post_likes").insert({ post_id: id, user_id: currentUser.id })
      : await supabase.from("post_likes").delete().eq("post_id", id).eq("user_id", currentUser.id);
    if (result.error) {
      console.error("Could not update post like.", result.error);
      setPosts((items) => items.map((item) => (item.id === id ? { ...item, liked: post.liked, likes: post.likes } : item)));
      flash(`Could not update like: ${result.error.message}`);
    }
  }, [currentUser.id, flash, posts, supabase, supabaseConfigured]);

  const toggleSave = useCallback(async (id: string) => {
    const post = posts.find((item) => item.id === id);
    if (!post) return;
    const shouldSave = !post.saved;
    setPosts((items) => items.map((item) => (item.id === id ? { ...item, saved: shouldSave } : item)));
    if (supabaseConfigured) {
      if (!supabase || !currentUser.id) {
        flash("Log in before saving posts.");
        return;
      }
      const result = shouldSave
        ? await supabase.from("saved_posts").insert({ post_id: id, user_id: currentUser.id })
        : await supabase.from("saved_posts").delete().eq("post_id", id).eq("user_id", currentUser.id);
      if (result.error) {
        console.error("Could not update saved post.", result.error);
        setPosts((items) => items.map((item) => (item.id === id ? { ...item, saved: post.saved } : item)));
        flash(`Could not update saved posts: ${result.error.message}`);
        return;
      }
    }
    flash(shouldSave ? "Saved for later" : "Removed from saved");
  }, [currentUser.id, flash, posts, supabase, supabaseConfigured]);

  const publishPost = useCallback(async ({
    text: rawText,
    file,
    feeling,
    gifUrl
  }: {
    text: string;
    file?: File | null;
    feeling?: string | null;
    gifUrl?: string | null;
  }) => {
    const text = rawText.trim();
    const cleanFeeling = feeling?.trim() || null;
    const cleanGifUrl = !file && gifUrl?.trim() ? gifUrl.trim() : null;
    if (!text && !file && !cleanFeeling && !cleanGifUrl) return false;

    const hashtags = Array.from(new Set(Array.from(text.matchAll(/#([a-z0-9_]{1,30})/gi), (m) => m[1].toLowerCase())));
    const mediaType: "image" | "video" | null = file ? (file.type.startsWith("video/") ? "video" : "image") : null;

    let postId = `demo-post-${Date.now()}`;
    let imageUrl: string | undefined = cleanGifUrl || undefined;
    let videoUrl: string | undefined;
    let mediaPath: string | null = null;

    if (supabaseConfigured) {
      if (!supabase || !currentUser.id) {
        flash("Log in before sharing a post.");
        return false;
      }
      if (file) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80) || (mediaType === "video" ? "video.mp4" : "photo.jpg");
        mediaPath = `${currentUser.id}/${Date.now()}-${safeName}`;
        const { error: uploadError } = await supabase.storage.from("post-media").upload(mediaPath, file, {
          contentType: file.type,
          cacheControl: "3600",
          upsert: true
        });
        if (uploadError) {
          console.error("Could not upload post media.", uploadError);
          flash(`Upload failed: ${uploadError.message}`);
          return false;
        }
      }

      const { data, error } = await supabase
        .from("posts")
        .insert({
          user_id: currentUser.id,
          body: text,
          media_path: mediaPath,
          media_type: mediaType,
          gif_url: cleanGifUrl,
          feeling: cleanFeeling,
          hashtags
        })
        .select("id")
        .single();
      if (error) {
        console.error("Could not publish post.", error);
        flash(`Could not publish post: ${error.message}`);
        return false;
      }
      postId = data.id;

      if (mediaPath) {
        const { data: signed } = await supabase.storage.from("post-media").createSignedUrl(mediaPath, 3600);
        if (signed?.signedUrl) {
          if (mediaType === "video") videoUrl = signed.signedUrl;
          else imageUrl = signed.signedUrl;
        }
      }
    } else if (file) {
      const localUrl = URL.createObjectURL(file);
      if (mediaType === "video") videoUrl = localUrl;
      else imageUrl = localUrl;
    }

    setPosts((items) => [
      {
        id: postId,
        person: currentUser,
        time: "just now",
        text,
        image: imageUrl,
        video: videoUrl,
        gifUrl: cleanGifUrl,
        mediaPath,
        mediaType,
        feeling: cleanFeeling,
        likes: 0,
        comments: 0,
        tag: hashtags[0],
        hashtags
      },
      ...items
    ]);
    setFollowCounts((counts) => ({ ...counts, posts: counts.posts + 1 }));
    flash("Your post is live");
    return true;
  }, [currentUser, flash, supabase, supabaseConfigured]);

  const submitPostComment = useCallback(async (postId: string, rawText: string, rawGifUrl: string | null = null) => {
    const text = rawText.trim();
    const gifUrl = rawGifUrl?.trim() || null;
    if (!text && !gifUrl) return false;
    let commentId = `demo-pc-${Date.now()}`;
    if (supabaseConfigured) {
      if (!supabase || !currentUser.id) {
        flash("Log in before commenting.");
        return false;
      }
      const { data, error } = await supabase
        .from("comments")
        .insert({ post_id: postId, user_id: currentUser.id, body: text, gif_url: gifUrl })
        .select("id")
        .single();
      if (error) {
        console.error("Could not post comment.", error);
        flash(`Could not post comment: ${error.message}`);
        return false;
      }
      commentId = data.id;
    }
    setPostComments((items) => ({
      ...items,
      [postId]: [...(items[postId] || []), { id: commentId, name: currentUser.name, body: text, gifUrl }]
    }));
    setPosts((items) => items.map((post) => (post.id === postId ? { ...post, comments: post.comments + 1 } : post)));
    return true;
  }, [currentUser.id, currentUser.name, flash, supabase, supabaseConfigured]);

  const toggleReelLike = useCallback(async (id: string) => {
    const reel = reels.find((item) => item.id === id);
    if (!reel) return;
    const shouldLike = !reel.liked;
    setReels((items) =>
      items.map((item) =>
        item.id === id ? { ...item, liked: shouldLike, likes: Math.max(0, item.likes + (shouldLike ? 1 : -1)) } : item
      )
    );
    if (!supabaseConfigured) return;
    if (!supabase || !currentUser.id) {
      flash("Log in before liking reels.");
      return;
    }
    const result = shouldLike
      ? await supabase.from("reel_likes").insert({ reel_id: id, user_id: currentUser.id })
      : await supabase.from("reel_likes").delete().eq("reel_id", id).eq("user_id", currentUser.id);
    if (result.error) {
      console.error("Could not update reel like.", result.error);
      setReels((items) => items.map((item) => (item.id === id ? { ...item, liked: reel.liked, likes: reel.likes } : item)));
      flash(`Could not update like: ${result.error.message}`);
    }
  }, [currentUser.id, flash, reels, supabase, supabaseConfigured]);

  const toggleReelSave = useCallback(async (id: string) => {
    const reel = reels.find((item) => item.id === id);
    if (!reel) return;
    const shouldSave = !reel.saved;
    setReels((items) => items.map((item) => (item.id === id ? { ...item, saved: shouldSave } : item)));
    if (supabaseConfigured) {
      if (!supabase || !currentUser.id) {
        flash("Log in before saving reels.");
        return;
      }
      const result = shouldSave
        ? await supabase.from("saved_reels").insert({ reel_id: id, user_id: currentUser.id })
        : await supabase.from("saved_reels").delete().eq("reel_id", id).eq("user_id", currentUser.id);
      if (result.error) {
        console.error("Could not update saved reel.", result.error);
        setReels((items) => items.map((item) => (item.id === id ? { ...item, saved: reel.saved } : item)));
        flash(`Could not update saved reels: ${result.error.message}`);
        return;
      }
    }
    flash(shouldSave ? "Reel saved for later" : "Removed from saved reels");
  }, [currentUser.id, flash, reels, supabase, supabaseConfigured]);

  const submitReelComment = useCallback(async (
    reelId: string,
    rawText: string,
    parentId: string | null = null,
    rawGifUrl: string | null = null
  ) => {
    const text = rawText.trim();
    const gifUrl = rawGifUrl?.trim() || null;
    if (!text && !gifUrl) return false;
    let commentId = `comment-${Date.now()}`;
    if (supabaseConfigured) {
      if (!supabase || !currentUser.id) {
        flash("Log in before commenting.");
        return false;
      }
      const { data, error } = await supabase
        .from("comments")
        .insert({ reel_id: reelId, user_id: currentUser.id, parent_id: parentId, body: text, gif_url: gifUrl })
        .select("id")
        .single();
      if (error) {
        console.error("Could not post reel comment.", error);
        flash(`Could not post comment: ${error.message}`);
        return false;
      }
      commentId = data.id;
    }
    setReels((items) =>
      items.map((reel) =>
        reel.id === reelId
          ? {
              ...reel,
              comments: [
                ...reel.comments,
                { id: commentId, userId: currentUser.id, name: currentUser.name, body: text, gifUrl, likes: 0, parentId }
              ]
            }
          : reel
      )
    );
    return true;
  }, [currentUser.id, currentUser.name, flash, supabase, supabaseConfigured]);

  const toggleCommentLike = useCallback(async (reelId: string, comment: ReelComment) => {
    const shouldLike = !comment.liked;
    setReels((items) =>
      items.map((reel) =>
        reel.id === reelId
          ? {
              ...reel,
              comments: reel.comments.map((item) =>
                item.id === comment.id
                  ? { ...item, liked: shouldLike, likes: Math.max(0, item.likes + (shouldLike ? 1 : -1)) }
                  : item
              )
            }
          : reel
      )
    );
    if (!supabaseConfigured) return;
    if (!supabase || !currentUser.id) {
      flash("Log in before liking comments.");
      return;
    }
    const result = shouldLike
      ? await supabase.from("comment_likes").insert({ comment_id: comment.id, user_id: currentUser.id })
      : await supabase.from("comment_likes").delete().eq("comment_id", comment.id).eq("user_id", currentUser.id);
    if (result.error) {
      console.error("Could not update comment like.", result.error);
      setReels((items) =>
        items.map((reel) =>
          reel.id === reelId
            ? {
                ...reel,
                comments: reel.comments.map((item) =>
                  item.id === comment.id ? { ...item, liked: comment.liked, likes: comment.likes } : item
                )
              }
            : reel
        )
      );
      flash(`Could not update comment like: ${result.error.message}`);
    }
  }, [currentUser.id, flash, supabase, supabaseConfigured]);

  const editReelComment = useCallback(async (reelId: string, comment: ReelComment) => {
    if (comment.userId !== currentUser.id) return;
    const body = window.prompt("Edit your comment", comment.body);
    if (body === null) return;
    if (!body.trim() || body.length > 1000) {
      flash("Comments must be between 1 and 1,000 characters.");
      return;
    }
    if (supabaseConfigured) {
      if (!supabase) return;
      const { data, error } = await supabase.from("comments").update({ body: body.trim() }).eq("id", comment.id).select("id").maybeSingle();
      if (error) {
        flash(`Could not edit comment: ${error.message}`);
        return;
      }
      if (!data) {
        flash("This comment could not be found or edited.");
        return;
      }
    }
    setReels((items) =>
      items.map((reel) =>
        reel.id === reelId
          ? { ...reel, comments: reel.comments.map((item) => (item.id === comment.id ? { ...item, body: body.trim() } : item)) }
          : reel
      )
    );
  }, [currentUser.id, flash, supabase, supabaseConfigured]);

  const deleteReelComment = useCallback(async (reelId: string, comment: ReelComment) => {
    if (comment.userId !== currentUser.id || !window.confirm("Delete this comment and its replies?")) return;
    if (supabaseConfigured) {
      if (!supabase) return;
      const { data, error } = await supabase.from("comments").delete().eq("id", comment.id).select("id").maybeSingle();
      if (error) {
        flash(`Could not delete comment: ${error.message}`);
        return;
      }
      if (!data) {
        flash("This comment could not be found or deleted.");
        return;
      }
    }
    setReels((items) =>
      items.map((reel) =>
        reel.id === reelId
          ? { ...reel, comments: reel.comments.filter((item) => item.id !== comment.id && item.parentId !== comment.id) }
          : reel
      )
    );
  }, [currentUser.id, flash, supabase, supabaseConfigured]);

  const editReel = useCallback(async (reel: Reel) => {
    if (reel.person.id !== currentUser.id) return;
    const caption = window.prompt("Edit your reel caption", reel.caption);
    if (caption === null) return;
    if (caption.length > 2200) {
      flash("Captions can be up to 2,200 characters.");
      return;
    }
    if (supabaseConfigured) {
      if (!supabase) return;
      const { data, error } = await supabase.from("reels").update({ caption: caption.trim() }).eq("id", reel.id).select("id").maybeSingle();
      if (error) {
        flash(`Could not edit reel: ${error.message}`);
        return;
      }
      if (!data) {
        flash("This reel could not be found or edited.");
        return;
      }
    }
    setReels((items) => items.map((item) => (item.id === reel.id ? { ...item, caption: caption.trim() } : item)));
  }, [currentUser.id, flash, supabase, supabaseConfigured]);

  const deleteReel = useCallback(async (reel: Reel) => {
    if (reel.person.id !== currentUser.id || !window.confirm("Delete this reel? This cannot be undone.")) return;
    if (supabaseConfigured) {
      if (!supabase) return;
      const { data, error } = await supabase.from("reels").delete().eq("id", reel.id).select("id").maybeSingle();
      if (error) {
        flash(`Could not delete reel: ${error.message}`);
        return;
      }
      if (!data) {
        flash("This reel could not be found or deleted.");
        return;
      }
      const cleanup = await Promise.all([
        reel.videoPath ? supabase.storage.from("reels").remove([reel.videoPath]) : Promise.resolve({ error: null }),
        reel.thumbnailPath ? supabase.storage.from("thumbnails").remove([reel.thumbnailPath]) : Promise.resolve({ error: null })
      ]);
      if (cleanup.some((result) => result.error)) {
        flash("Reel deleted, but media cleanup did not finish.");
      } else {
        flash("Your reel was deleted");
      }
    } else {
      flash("Your reel was deleted");
    }
    setReels((items) => items.filter((item) => item.id !== reel.id));
  }, [currentUser.id, flash, supabase, supabaseConfigured]);

  const reportReel = useCallback(async (reel: Reel) => {
    const reason = window.prompt("Why are you reporting this reel? (At least 3 characters)");
    if (!reason) return;
    if (!supabase || !currentUser.id || !supabaseConfigured) {
      flash("Reporting requires a connected account.");
      return;
    }
    const { error } = await supabase.from("content_reports").insert({
      reporter_id: currentUser.id,
      reel_id: reel.id,
      reason: reason.trim()
    });
    if (error) {
      flash(`Could not submit report: ${error.message}`);
      return;
    }
    flash("Thanks. Your report was sent for review.");
  }, [currentUser.id, flash, supabase, supabaseConfigured]);

  const blockUser = useCallback(async (person: Person): Promise<boolean> => {
    if (!person.id || person.id === currentUser.id) {
      flash("Cannot block this account.");
      return false;
    }
    if (supabaseConfigured) {
      if (!supabase || !currentUser.id) {
        flash("Blocking requires a signed-in account.");
        return false;
      }
      const { error } = await supabase
        .from("blocks")
        .insert({ blocker_id: currentUser.id, blocked_id: person.id });
      if (error) {
        flash(`Could not block @${person.handle}: ${error.message}`);
        return false;
      }
    }
    setBlockedUsers((prev) => (prev.some((p) => p.id === person.id || p.handle === person.handle) ? prev : [person, ...prev]));
    setPosts((prev) => prev.filter((item) => item.person.id !== person.id && item.person.handle !== person.handle));
    setStories((prev) => prev.filter((item) => item.person.id !== person.id && item.person.handle !== person.handle));
    setReels((prev) => prev.filter((item) => item.person.id !== person.id && item.person.handle !== person.handle));
    setChats((prev) => prev.filter((item) => item.person.id !== person.id && item.person.handle !== person.handle));
    setSuggestedPeople((prev) => prev.filter((item) => item.id !== person.id && item.handle !== person.handle));
    if (supabaseConfigured) void loadFollowData();
    flash(`Blocked @${person.handle}`);
    return true;
  }, [currentUser.id, flash, loadFollowData, supabase, supabaseConfigured]);

  const unblockUser = useCallback(async (person: Person): Promise<boolean> => {
    if (!person.id && !person.handle) return false;
    if (supabaseConfigured) {
      if (!supabase || !currentUser.id || !person.id) return false;
      const { error } = await supabase
        .from("blocks")
        .delete()
        .eq("blocker_id", currentUser.id)
        .eq("blocked_id", person.id);
      if (error) {
        flash(`Could not unblock @${person.handle}: ${error.message}`);
        return false;
      }
    }
    setBlockedUsers((prev) => prev.filter((p) => p.id !== person.id && p.handle !== person.handle));
    flash(`Unblocked @${person.handle}`);
    return true;
  }, [currentUser.id, flash, supabase, supabaseConfigured]);

  const blockReelAuthor = useCallback(async (reel: Reel) => {
    if (!reel.person.id || reel.person.id === currentUser.id || !window.confirm(`Block @${reel.person.handle}? You will no longer see each other’s content.`)) return;
    await blockUser(reel.person);
  }, [blockUser, currentUser.id]);

  const updateSettings = useCallback(async (patch: Partial<UserSettings>): Promise<boolean> => {
    const nextSettings: UserSettings = { ...userSettings, ...patch };
    setUserSettings(nextSettings);

    if (patch.appearance === "dark") setDarkMode(true);
    else if (patch.appearance === "light") setDarkMode(false);
    else if (patch.appearance === "system" && typeof window !== "undefined" && window.matchMedia) {
      setDarkMode(window.matchMedia("(prefers-color-scheme: dark)").matches);
    }

    if (!supabaseConfigured || !supabase || !currentUser.id) {
      flash("Preferences updated");
      return true;
    }

    const dbPayload = {
      user_id: currentUser.id,
      notify_likes: nextSettings.notifyLikes,
      notify_comments: nextSettings.notifyComments,
      notify_follows: nextSettings.notifyFollows,
      notify_messages: nextSettings.notifyMessages,
      pause_all_notifications: nextSettings.pauseAllNotifications,
      story_audience: nextSettings.storyAudience,
      allow_story_replies: nextSettings.allowStoryReplies,
      archive_stories: nextSettings.archiveStories,
      who_can_message: nextSettings.whoCanMessage,
      show_read_receipts: nextSettings.showReadReceipts,
      who_can_comment: nextSettings.whoCanComment,
      filter_hidden_words: nextSettings.filterHiddenWords,
      who_can_tag: nextSettings.whoCanTag,
      who_can_mention: nextSettings.whoCanMention,
      hide_like_counts: nextSettings.hideLikeCounts,
      appearance: nextSettings.appearance,
      language: nextSettings.language,
      reduced_motion: nextSettings.reducedMotion,
      high_contrast: nextSettings.highContrast,
      auto_captions: nextSettings.autoCaptions
    };

    const { error } = await supabase.from("user_settings").upsert(dbPayload, { onConflict: "user_id" });
    if (error) {
      console.error("Failed to save settings.", error);
      flash(`Could not save setting: ${error.message}`);
      return false;
    }
    flash("Settings saved");
    return true;
  }, [currentUser.id, flash, supabase, supabaseConfigured, userSettings]);

  const muteUser = useCallback(async (
    person: Person,
    opts?: { mutePosts?: boolean; muteStories?: boolean }
  ): Promise<boolean> => {
    const mutePosts = opts?.mutePosts ?? true;
    const muteStories = opts?.muteStories ?? true;
    if (!person.id || person.id === currentUser.id) return false;
    if (supabaseConfigured) {
      if (!supabase || !currentUser.id) return false;
      const { error } = await supabase.from("mutes").upsert(
        { muter_id: currentUser.id, muted_id: person.id, mute_posts: mutePosts, mute_stories: muteStories },
        { onConflict: "muter_id,muted_id" }
      );
      if (error) {
        flash(`Could not mute @${person.handle}: ${error.message}`);
        return false;
      }
    }
    setMutedUsers((prev) => {
      const rest = prev.filter((item) => item.person.id !== person.id);
      return [{ person, mutePosts, muteStories }, ...rest];
    });
    flash(`Muted @${person.handle}`);
    return true;
  }, [currentUser.id, flash, supabase, supabaseConfigured]);

  const unmuteUser = useCallback(async (person: Person): Promise<boolean> => {
    if (!person.id && !person.handle) return false;
    if (supabaseConfigured) {
      if (!supabase || !currentUser.id || !person.id) return false;
      const { error } = await supabase.from("mutes").delete().eq("muter_id", currentUser.id).eq("muted_id", person.id);
      if (error) {
        flash(`Could not unmute @${person.handle}: ${error.message}`);
        return false;
      }
    }
    setMutedUsers((prev) => prev.filter((item) => item.person.id !== person.id && item.person.handle !== person.handle));
    flash(`Unmuted @${person.handle}`);
    return true;
  }, [currentUser.id, flash, supabase, supabaseConfigured]);

  const toggleCloseFriend = useCallback(async (person: Person): Promise<boolean> => {
    if (!person.id || person.id === currentUser.id) return false;
    const exists = closeFriends.some((p) => p.id === person.id || p.handle === person.handle);
    if (supabaseConfigured) {
      if (!supabase || !currentUser.id) return false;
      const res = exists
        ? await supabase.from("close_friends").delete().eq("user_id", currentUser.id).eq("friend_id", person.id)
        : await supabase.from("close_friends").insert({ user_id: currentUser.id, friend_id: person.id });
      if (res.error) {
        flash(`Could not update close friends: ${res.error.message}`);
        return false;
      }
    }
    setCloseFriends((prev) => (exists ? prev.filter((p) => p.id !== person.id && p.handle !== person.handle) : [person, ...prev]));
    flash(exists ? `Removed @${person.handle} from close friends` : `Added @${person.handle} to close friends`);
    return true;
  }, [closeFriends, currentUser.id, flash, supabase, supabaseConfigured]);

  const toggleRestrictUser = useCallback(async (person: Person): Promise<boolean> => {
    if (!person.id || person.id === currentUser.id) return false;
    const exists = restrictedUsers.some((p) => p.id === person.id || p.handle === person.handle);
    if (supabaseConfigured) {
      if (!supabase || !currentUser.id) return false;
      const res = exists
        ? await supabase.from("restricted_accounts").delete().eq("user_id", currentUser.id).eq("restricted_id", person.id)
        : await supabase.from("restricted_accounts").insert({ user_id: currentUser.id, restricted_id: person.id });
      if (res.error) {
        flash(`Could not update restricted list: ${res.error.message}`);
        return false;
      }
    }
    setRestrictedUsers((prev) => (exists ? prev.filter((p) => p.id !== person.id && p.handle !== person.handle) : [person, ...prev]));
    flash(exists ? `Unrestricted @${person.handle}` : `Restricted @${person.handle}`);
    return true;
  }, [currentUser.id, flash, restrictedUsers, supabase, supabaseConfigured]);

  const addHiddenWord = useCallback(async (
    rawWord: string,
    opts?: { hideComments?: boolean; hideMessages?: boolean }
  ): Promise<boolean> => {
    const word = rawWord.trim().toLowerCase();
    if (!word || word.length > 80) {
      flash("Enter a word or phrase up to 80 characters.");
      return false;
    }
    if (hiddenWords.some((item) => item.word.toLowerCase() === word)) {
      flash("That word is already in your hidden words list.");
      return false;
    }
    const hideComments = opts?.hideComments ?? true;
    const hideMessages = opts?.hideMessages ?? true;
    let id = `hw-${Date.now()}`;

    if (supabaseConfigured) {
      if (!supabase || !currentUser.id) return false;
      const { data, error } = await supabase
        .from("hidden_words")
        .insert({ user_id: currentUser.id, word, hide_comments: hideComments, hide_messages: hideMessages })
        .select("id")
        .single();
      if (error) {
        flash(`Could not add hidden word: ${error.message}`);
        return false;
      }
      id = data.id;
    }
    setHiddenWords((prev) => [{ id, word, hideComments, hideMessages }, ...prev]);
    flash(`Added “${word}” to hidden words`);
    return true;
  }, [currentUser.id, flash, hiddenWords, supabase, supabaseConfigured]);

  const removeHiddenWord = useCallback(async (id: string): Promise<boolean> => {
    if (supabaseConfigured) {
      if (!supabase || !currentUser.id) return false;
      const { error } = await supabase.from("hidden_words").delete().eq("id", id).eq("user_id", currentUser.id);
      if (error) {
        flash(`Could not remove hidden word: ${error.message}`);
        return false;
      }
    }
    setHiddenWords((prev) => prev.filter((item) => item.id !== id));
    flash("Hidden word removed");
    return true;
  }, [currentUser.id, flash, supabase, supabaseConfigured]);

  const toggleHiddenWordScope = useCallback(async (
    entry: HiddenWordEntry,
    field: "hideComments" | "hideMessages"
  ): Promise<boolean> => {
    const nextComments = field === "hideComments" ? !entry.hideComments : entry.hideComments;
    const nextMessages = field === "hideMessages" ? !entry.hideMessages : entry.hideMessages;
    if (supabaseConfigured) {
      if (!supabase || !currentUser.id) return false;
      const { error } = await supabase
        .from("hidden_words")
        .update({ hide_comments: nextComments, hide_messages: nextMessages })
        .eq("id", entry.id)
        .eq("user_id", currentUser.id);
      if (error) {
        flash(`Could not update hidden word: ${error.message}`);
        return false;
      }
    }
    setHiddenWords((prev) =>
      prev.map((item) => (item.id === entry.id ? { ...item, hideComments: nextComments, hideMessages: nextMessages } : item))
    );
    return true;
  }, [currentUser.id, flash, supabase, supabaseConfigured]);

  const containsHiddenWord = useCallback((text: string, target: "comments" | "messages"): boolean => {
    if (!userSettings.filterHiddenWords || !text.trim() || !hiddenWords.length) return false;
    const lower = text.toLowerCase();
    return hiddenWords.some((entry) => {
      if (target === "comments" && !entry.hideComments) return false;
      if (target === "messages" && !entry.hideMessages) return false;
      return entry.word.length > 0 && lower.includes(entry.word.toLowerCase());
    });
  }, [hiddenWords, userSettings.filterHiddenWords]);

  const submitProblemReport = useCallback(async (rawReason: string): Promise<boolean> => {
    const reason = rawReason.trim();
    if (reason.length < 3) {
      flash("Please describe the problem in at least 3 characters.");
      return false;
    }
    if (!supabaseConfigured || !supabase || !currentUser.id) {
      flash("Thanks for the report. Saved for this session.");
      setReportModalOpen(false);
      return true;
    }
    const { error } = await supabase.from("content_reports").insert({
      reporter_id: currentUser.id,
      reason,
      category: "problem"
    });
    if (error) {
      flash(`Could not submit report: ${error.message}`);
      return false;
    }
    setReportModalOpen(false);
    flash("Report submitted. Thank you for helping improve Orbit.");
    return true;
  }, [currentUser.id, flash, supabase, supabaseConfigured]);

  const changePassword = useCallback(async (newPassword: string): Promise<{ ok: boolean; error?: string }> => {
    if (newPassword.length < 6) {
      return { ok: false, error: "Password must be at least 6 characters." };
    }
    if (!supabaseConfigured || !supabase) {
      return { ok: false, error: "Changing passwords requires a connected Supabase project." };
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      return { ok: false, error: error.message };
    }
    flash("Password updated successfully");
    return { ok: true };
  }, [flash, supabase, supabaseConfigured]);

  const fetchArchivedStories = useCallback(async (): Promise<Story[]> => {
    if (!supabaseConfigured || !supabase || !currentUser.id) {
      return stories.filter((s) => s.person.handle === currentUser.handle);
    }
    const { data, error } = await supabase
      .from("stories")
      .select("id, user_id, media_path, media_type, caption, audience, created_at, expires_at")
      .eq("user_id", currentUser.id)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error || !data) return [];
    const resolved = await Promise.all(
      data.map(async (row): Promise<Story | null> => {
        const { data: signed } = await supabase.storage.from("stories").createSignedUrl(row.media_path, 3600);
        if (!signed?.signedUrl) return null;
        return {
          id: row.id,
          person: currentUser,
          mediaUrl: signed.signedUrl,
          mediaType: row.media_type === "video" ? "video" : "image",
          caption: row.caption || "",
          audience: row.audience === "close_friends" ? "close_friends" : "everyone",
          createdAt: row.created_at,
          expiresAt: row.expires_at
        };
      })
    );
    return resolved.filter((item): item is Story => item !== null);
  }, [currentUser, stories, supabase, supabaseConfigured]);

  const publishReel = useCallback(async ({
    file,
    thumbnailFile,
    caption,
    hashtags,
    unlockAt,
    onProgress
  }: {
    file: File;
    thumbnailFile: File | null;
    caption: string;
    hashtags: string[];
    unlockAt: string | null;
    onProgress: (pct: number) => void;
  }) => {
    if (supabaseConfigured && (!supabase || !currentUser.id)) {
      flash("Log in before uploading a reel.");
      return false;
    }
    try {
      if (!supabaseConfigured || !supabase || !currentUser.id) {
        const newReel: Reel = {
          id: `reel-${Date.now()}`,
          person: currentUser,
          caption: caption.trim(),
          video: URL.createObjectURL(file),
          likes: 0,
          comments: [],
          hashtags,
          unlockAt
        };
        setReels((items) => [newReel, ...items]);
      } else {
        const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
        if (!url) throw new Error("Supabase URL is missing from this browser.");
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        if (!sessionData.session?.access_token) throw new Error("Your session expired. Log in again before uploading.");
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80) || "reel.mp4";
        const videoPath = `${currentUser.id}/${file.lastModified}-${file.size}-${safeName}`;
        await new Promise<void>((resolve, reject) => {
          const upload = new TusUpload(file, {
            endpoint: `${url}/storage/v1/upload/resumable`,
            retryDelays: [0, 1000, 3000, 5000, 10000],
            chunkSize: 6 * 1024 * 1024,
            headers: { authorization: `Bearer ${sessionData.session.access_token}`, "x-upsert": "true" },
            metadata: {
              bucketName: "reels",
              objectName: videoPath,
              contentType: file.type,
              cacheControl: "3600"
            },
            onProgress: (sent, total) => onProgress(Math.round((sent / total) * 90)),
            onError: reject,
            onSuccess: () => resolve(),
            removeFingerprintOnSuccess: true
          });
          void upload
            .findPreviousUploads()
            .then((previousUploads) => {
              if (previousUploads.length) upload.resumeFromPreviousUpload(previousUploads[0]);
              upload.start();
            })
            .catch(reject);
        });
        let thumbnailPath: string | null = null;
        if (thumbnailFile) {
          thumbnailPath = `${currentUser.id}/${thumbnailFile.lastModified}-${thumbnailFile.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80)}`;
          const { error } = await supabase.storage.from("thumbnails").upload(thumbnailPath, thumbnailFile, {
            contentType: thumbnailFile.type,
            cacheControl: "3600",
            upsert: true
          });
          if (error) throw error;
        }
        onProgress(95);
        const { data: reelRow, error: insertError } = await supabase
          .from("reels")
          .insert({
            user_id: currentUser.id,
            caption: caption.trim(),
            video_path: videoPath,
            thumbnail_path: thumbnailPath,
            hashtags,
            unlock_at: unlockAt
          })
          .select("id")
          .single();
        if (insertError) throw insertError;
        reelOffsetRef.current += 1;
        const { data: video, error: videoError } = await supabase.storage.from("reels").createSignedUrl(videoPath, 3600);
        if (videoError) throw videoError;
        const poster = thumbnailPath ? await supabase.storage.from("thumbnails").createSignedUrl(thumbnailPath, 3600) : null;
        if (poster?.error) throw poster.error;
        setReels((items) => [
          {
            id: reelRow.id,
            person: currentUser,
            caption: caption.trim(),
            video: video.signedUrl,
            poster: poster?.data?.signedUrl,
            videoPath,
            thumbnailPath,
            hashtags,
            unlockAt,
            likes: 0,
            liked: false,
            saved: false,
            comments: []
          },
          ...items
        ]);
        onProgress(100);
      }
      setUploadFile(null);
      flash("Your reel is ready to watch");
      router.push("/reels");
      return true;
    } catch (error) {
      console.error("Could not upload reel.", error);
      flash(error instanceof Error ? `Upload failed: ${error.message}` : "The reel could not be uploaded.");
      return false;
    }
  }, [currentUser, flash, router, supabase, supabaseConfigured]);

  const toggleFollow = useCallback(async (handle: string, targetPerson?: Person) => {
    const target =
      targetPerson ||
      suggestedPeople.find((person) => person.handle === handle) ||
      demoPeople.find((person) => person.handle === handle);
    if (!target || target.id === currentUser.id) return;
    const isFollowing = following.includes(handle);
    const isPending = followRequests.includes(handle);
    if (!supabaseConfigured) {
      setFollowing((items) => (isFollowing ? items.filter((item) => item !== handle) : [...items, handle]));
      return;
    }
    if (!supabase || !currentUser.id || !target.id) {
      flash("That account is not available to follow.");
      return;
    }
    const result =
      isFollowing || isPending
        ? await supabase.from("follows").delete().eq("follower_id", currentUser.id).eq("following_id", target.id)
        : await supabase.from("follows").insert({ follower_id: currentUser.id, following_id: target.id }).select("status").single();
    if (result.error) {
      flash(`Could not update follow: ${result.error.message}`);
      return;
    }
    await loadFollowData();
    const requestStatus = !isFollowing && !isPending && "data" in result ? result.data?.status : null;
    flash(isFollowing || isPending ? "Follow removed" : requestStatus === "pending" ? "Follow request sent" : "You’re now following this account");
  }, [currentUser.id, flash, followRequests, following, loadFollowData, suggestedPeople, supabase, supabaseConfigured]);

  const respondToFollowRequest = useCallback(async (follower: Person, status: "accepted" | "rejected") => {
    if (!supabase || !currentUser.id || !follower.id) return;
    const { error } = await supabase
      .from("follows")
      .update({ status })
      .eq("follower_id", follower.id)
      .eq("following_id", currentUser.id)
      .eq("status", "pending");
    if (error) {
      flash(`Could not update follow request: ${error.message}`);
      return;
    }
    await loadFollowData();
    flash(status === "accepted" ? `${follower.name} can now follow your private account` : "Follow request declined");
  }, [currentUser.id, flash, loadFollowData, supabase]);

  const markNotificationsRead = useCallback(async () => {
    const unread = notifications.filter((notification) => !notification.readAt);
    if (!unread.length) return;
    if (supabaseConfigured && supabase && currentUser.id) {
      const { error } = await supabase
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("user_id", currentUser.id)
        .is("read_at", null);
      if (error) {
        flash(`Could not update notifications: ${error.message}`);
        return;
      }
    }
    const now = new Date().toISOString();
    setNotifications((items) => items.map((item) => (item.readAt ? item : { ...item, readAt: now })));
  }, [currentUser.id, flash, notifications, supabase, supabaseConfigured]);

  const saveRecentSearch = useCallback(async (value: string) => {
    const query = value.trim().slice(0, 120);
    if (!query) return;
    setRecentSearches((items) => [query, ...items.filter((item) => item.toLowerCase() !== query.toLowerCase())].slice(0, 8));
    if (!supabase || !currentUser.id || !supabaseConfigured) return;
    await supabase.from("recent_searches").delete().eq("user_id", currentUser.id).eq("query", query);
    await supabase.from("recent_searches").insert({ user_id: currentUser.id, query });
  }, [currentUser.id, supabase, supabaseConfigured]);

  const clearRecentSearches = useCallback(async () => {
    if (supabase && currentUser.id && supabaseConfigured) {
      const { error } = await supabase.from("recent_searches").delete().eq("user_id", currentUser.id);
      if (error) {
        flash(`Could not clear recent searches: ${error.message}`);
        return;
      }
    }
    setRecentSearches([]);
  }, [currentUser.id, flash, supabase, supabaseConfigured]);

  const sendMessage = useCallback(async (
    chatId: string,
    rawText: string,
    options?: { mediaUrl?: string | null }
  ) => {
    const text = rawText.trim();
    const mediaUrl = options?.mediaUrl?.trim() || null;
    if (!text && !mediaUrl) return false;
    const messageType: ChatMessage["messageType"] = mediaUrl ? "gif" : "text";
    const preview = mediaUrl ? "Sent a GIF" : text;

    if (supabaseConfigured) {
      if (!supabase || !currentUser.id || !chatId) {
        flash("Choose a conversation before sending a message.");
        return false;
      }
      const { data, error } = await supabase
        .from("messages")
        .insert({
          conversation_id: chatId,
          sender_id: currentUser.id,
          body: text,
          message_type: messageType,
          media_url: mediaUrl
        })
        .select("id, created_at")
        .single();
      if (error) {
        flash(`Could not send message: ${error.message}`);
        return false;
      }
      setChats((items) =>
        items.map((item) =>
          item.id === chatId
            ? {
                ...item,
                preview,
                time: "just now",
                messages: item.messages.some((message) => message.id === data.id)
                  ? item.messages
                  : [
                      ...item.messages,
                      {
                        id: data.id,
                        from: "me",
                        text,
                        createdAt: data.created_at,
                        messageType,
                        mediaUrl
                      }
                    ]
              }
            : item
        )
      );
      return true;
    }
    setChats((items) =>
      items.map((item) =>
        item.id === chatId
          ? {
              ...item,
              preview: mediaUrl ? "You: Sent a GIF" : `You: ${text}`,
              time: "now",
              messages: [
                ...item.messages,
                { id: `dm-${Date.now()}`, from: "me", text, messageType, mediaUrl }
              ]
            }
          : item
      )
    );
    return true;
  }, [currentUser.id, flash, supabase, supabaseConfigured]);

  const markConversationRead = useCallback(async (chatId: string) => {
    if (!chatId) return;
    if (!supabaseConfigured) {
      setChats((items) => items.map((c) => (c.id === chatId && c.unread ? { ...c, unread: false } : c)));
      return;
    }
    if (!supabase) return;
    const { error } = await supabase.rpc("mark_conversation_read", { target_conversation: chatId });
    if (error) {
      console.error("Could not mark conversation as read.", error);
      return;
    }
    setChats((items) => items.map((c) => (c.id === chatId ? { ...c, unread: false } : c)));
  }, [supabase, supabaseConfigured]);

  const removeChatFromInbox = useCallback(async (chatId: string) => {
    const previous = chats;
    setChats((items) => items.filter((item) => item.id !== chatId));
    if (!supabaseConfigured) {
      flash("Conversation removed from inbox");
      return true;
    }
    if (!supabase || !currentUser.id) {
      setChats(previous);
      flash("Log in before removing conversations.");
      return false;
    }
    const { error } = await supabase.rpc("remove_conversation_from_inbox", { target_conversation: chatId });
    if (error) {
      console.error("Could not remove conversation from inbox.", error);
      setChats(previous);
      flash(`Could not remove conversation: ${error.message}`);
      return false;
    }
    flash("Conversation removed from inbox");
    return true;
  }, [chats, currentUser.id, flash, supabase, supabaseConfigured]);

  const searchPeopleForInbox = useCallback(async (rawQuery: string): Promise<Person[]> => {
    const query = rawQuery.trim().replace(/^[@#]/, "").replace(/[%_*]/g, "").toLowerCase();
    if (!supabaseConfigured || !supabase || !currentUser.id) {
      const pool = Array.from(new Map([...demoPeople, ...suggestedPeople].map((p) => [p.handle, p])).values()).filter(
        (p) => p.handle !== currentUser.handle
      );
      if (!query) return pool;
      return pool.filter(
        (p) => p.name.toLowerCase().includes(query) || p.handle.toLowerCase().includes(query)
      );
    }

    if (!query) {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, username, display_name, bio, avatar_url, website, is_private")
        .neq("id", currentUser.id)
        .limit(25);
      if (error) {
        flash(`Could not load people: ${error.message}`);
        return [];
      }
      return (data || []).map((row) => mapProfile(row as ProfileRow));
    }

    const [usernameRes, nameRes] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, username, display_name, bio, avatar_url, website, is_private")
        .neq("id", currentUser.id)
        .ilike("username", `%${query}%`)
        .limit(12),
      supabase
        .from("profiles")
        .select("id, username, display_name, bio, avatar_url, website, is_private")
        .neq("id", currentUser.id)
        .ilike("display_name", `%${query}%`)
        .limit(12)
    ]);
    if (usernameRes.error) {
      flash(`Could not search users: ${usernameRes.error.message}`);
      return [];
    }
    if (nameRes.error) {
      flash(`Could not search users: ${nameRes.error.message}`);
      return [];
    }
    const dedup = new Map<string, Person>();
    [...(usernameRes.data || []), ...(nameRes.data || [])].forEach((row) => {
      const person = mapProfile(row as ProfileRow);
      if (person.id && person.id !== currentUser.id) dedup.set(person.id, person);
    });
    return Array.from(dedup.values());
  }, [currentUser.handle, currentUser.id, flash, suggestedPeople, supabase, supabaseConfigured]);

  const startConversationWithUser = useCallback(async (target: Person): Promise<string | null> => {
    if (!target || target.handle === currentUser.handle || (target.id && target.id === currentUser.id)) {
      flash("Choose another person to message.");
      return null;
    }

    const existing = chats.find(
      (chat) =>
        (target.id && chat.person.id && chat.person.id === target.id) ||
        chat.person.handle === target.handle
    );
    if (existing) {
      return existing.id;
    }

    if (!supabaseConfigured) {
      const newChatId = `demo-chat-${target.handle}`;
      setChats((items) => {
        if (items.some((item) => item.id === newChatId || item.person.handle === target.handle)) return items;
        return [
          {
            id: newChatId,
            person: target,
            preview: "Start a conversation",
            time: "just now",
            unread: false,
            messages: []
          },
          ...items
        ];
      });
      return newChatId;
    }

    if (!supabase || !currentUser.id || !target.id) {
      flash("That account is not available for messaging.");
      return null;
    }

    const { data: conversationId, error } = await supabase.rpc("create_conversation_with", { target_user: target.id });
    if (error) {
      console.error("Could not start conversation.", error);
      flash(error.message || "Could not start conversation.");
      return null;
    }

    await loadChats();
    return typeof conversationId === "string" ? conversationId : null;
  }, [chats, currentUser.handle, currentUser.id, flash, loadChats, supabase, supabaseConfigured]);

  const replyToStory = useCallback(
    async (person: Person, rawText: string, mediaUrl: string | null = null, storyCaption?: string) => {
      const text = rawText.trim();
      const cleanMediaUrl = mediaUrl?.trim() || null;
      if (!text && !cleanMediaUrl) return false;

      if (!person || person.handle === currentUser.handle || (person.id && person.id === currentUser.id)) {
        flash("Reply to another member's story to start a chat.");
        return false;
      }

      const conversationId = await startConversationWithUser(person);
      if (!conversationId) return false;

      const replyBody =
        text && storyCaption ? `Replied to your story (“${storyCaption.slice(0, 60)}”): ${text}` : text;
      const sent = await sendMessage(conversationId, replyBody, { mediaUrl: cleanMediaUrl });
      if (sent) flash(`Reply sent to ${person.name}`);
      return sent;
    },
    [currentUser.handle, currentUser.id, flash, sendMessage, startConversationWithUser]
  );

  const fetchPostById = useCallback(async (id: string): Promise<Post | null> => {
    const existing = posts.find((item) => item.id === id);
    if (existing) return existing;
    if (!supabaseConfigured || !supabase) return null;

    const { data, error } = await supabase
      .from("posts")
      .select("id, user_id, body, media_path, media_type, feeling, hashtags, created_at, profiles!posts_user_id_fkey(id, username, display_name, bio, avatar_url, website, is_private), post_likes(user_id), saved_posts(user_id), comments(id, body, profiles!comments_user_id_fkey(display_name, username))")
      .eq("id", id)
      .maybeSingle();

    if (error || !data) return null;
    const mapped = await mapPostRow(data as Record<string, unknown>);
    setPosts((items) => (items.some((p) => p.id === mapped.post.id) ? items : [mapped.post, ...items]));
    setPostComments((items) => ({ ...items, [mapped.post.id]: mapped.comments }));
    return mapped.post;
  }, [mapPostRow, posts, supabase, supabaseConfigured]);

  const fetchReelById = useCallback(async (id: string): Promise<Reel | null> => {
    const existing = reels.find((item) => item.id === id);
    if (existing) return existing;
    if (!supabaseConfigured || !supabase) return null;

    const { data, error } = await supabase
      .from("reels")
      .select("id, user_id, caption, video_path, thumbnail_path, hashtags, unlock_at, created_at, profiles!reels_user_id_fkey(id, username, display_name, bio, avatar_url, website, is_private), reel_likes(user_id), saved_reels(user_id), comments(id, user_id, body, parent_id, created_at, profiles!comments_user_id_fkey(username, display_name), comment_likes(user_id))")
      .eq("id", id)
      .maybeSingle();

    if (error || !data) return null;
    const mapped = await mapReelRow(data as Record<string, unknown>);
    setReels((items) => (items.some((r) => r.id === mapped.id) ? items : [mapped, ...items]));
    return mapped;
  }, [mapReelRow, reels, supabase, supabaseConfigured]);

  const fetchProfileByUsername = useCallback(async (rawUsername: string) => {
    const username = decodeURIComponent(rawUsername).replace(/^@/, "").toLowerCase();
    if (username === currentUser.handle.toLowerCase()) {
      const ownPosts = posts.filter((p) => p.person.handle.toLowerCase() === username);
      const ownReels = reels.filter((r) => r.person.handle.toLowerCase() === username);
      return {
        person: currentUser,
        followers: followCounts.followers,
        following: followCounts.following,
        posts: ownPosts.length || followCounts.posts,
        userPosts: ownPosts,
        userReels: ownReels
      };
    }

    if (!supabaseConfigured || !supabase) {
      const localMatch = [...demoPeople, ...suggestedPeople].find((p) => p.handle.toLowerCase() === username) || null;
      const localPosts = localMatch ? posts.filter((p) => p.person.handle.toLowerCase() === username) : [];
      const localReels = localMatch ? reels.filter((r) => r.person.handle.toLowerCase() === username) : [];
      return {
        person: localMatch,
        followers: localMatch ? 128 : 0,
        following: localMatch ? 84 : 0,
        posts: localPosts.length,
        userPosts: localPosts,
        userReels: localReels
      };
    }

    const { data: profileData, error } = await supabase
      .from("profiles")
      .select("id, username, display_name, bio, avatar_url, website, is_private")
      .ilike("username", username)
      .maybeSingle();

    if (error || !profileData) {
      return { person: null, followers: 0, following: 0, posts: 0, userPosts: [], userReels: [] };
    }

    const person = mapProfile(profileData as ProfileRow);
    const [followersRes, followingRes, postCountRes, userPostsRes, userReelsRes] = await Promise.all([
      supabase.from("follows").select("follower_id", { count: "exact", head: true }).eq("following_id", person.id!).eq("status", "accepted"),
      supabase.from("follows").select("following_id", { count: "exact", head: true }).eq("follower_id", person.id!).eq("status", "accepted"),
      supabase.from("posts").select("id", { count: "exact", head: true }).eq("user_id", person.id!),
      supabase
        .from("posts")
        .select("id, user_id, body, media_path, media_type, gif_url, feeling, hashtags, created_at, profiles!posts_user_id_fkey(id, username, display_name, bio, avatar_url, website, is_private), post_likes(user_id), saved_posts(user_id), comments(id, body, gif_url, profiles!comments_user_id_fkey(display_name, username))")
        .eq("user_id", person.id!)
        .order("created_at", { ascending: false })
        .limit(30),
      supabase
        .from("reels")
        .select("id, user_id, caption, video_path, thumbnail_path, hashtags, unlock_at, created_at, profiles!reels_user_id_fkey(id, username, display_name, bio, avatar_url, website, is_private), reel_likes(user_id), saved_reels(user_id), comments(id, user_id, body, gif_url, parent_id, created_at, profiles!comments_user_id_fkey(username, display_name), comment_likes(user_id))")
        .eq("user_id", person.id!)
        .order("created_at", { ascending: false })
        .limit(20)
    ]);

    const mappedPosts = await Promise.all(((userPostsRes.data || []) as Array<Record<string, unknown>>).map((r) => mapPostRow(r)));
    const mappedReels = await Promise.all(((userReelsRes.data || []) as Array<Record<string, unknown>>).map((r) => mapReelRow(r)));
    const userPosts = mappedPosts.map((m) => m.post);

    if (mappedPosts.length) {
      setPosts((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        const additions = userPosts.filter((p) => !seen.has(p.id));
        return additions.length ? [...prev, ...additions] : prev;
      });
      setPostComments((prev) => ({
        ...prev,
        ...Object.fromEntries(mappedPosts.map((m) => [m.post.id, m.comments]))
      }));
    }
    if (mappedReels.length) {
      setReels((prev) => {
        const seen = new Set(prev.map((r) => r.id));
        const additions = mappedReels.filter((r) => !seen.has(r.id));
        return additions.length ? [...prev, ...additions] : prev;
      });
    }

    return {
      person,
      followers: followersRes.count || 0,
      following: followingRes.count || 0,
      posts: postCountRes.count || userPosts.length,
      userPosts,
      userReels: mappedReels
    };
  }, [currentUser, followCounts.followers, followCounts.following, followCounts.posts, mapPostRow, mapReelRow, posts, reels, suggestedPeople, supabase, supabaseConfigured]);

  const logOut = useCallback(async () => {
    if (supabase && supabaseConfigured) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        flash(`Could not log out: ${error.message}`);
        return;
      }
    }
    router.replace("/login");
    router.refresh();
  }, [flash, router, supabase, supabaseConfigured]);

  const deleteAccount = useCallback(async () => {
    if (!window.confirm("Permanently delete your Orbit account and its data? This cannot be undone.")) return;
    if (!supabase || !currentUser.id || !supabaseConfigured) {
      flash("Account deletion is available after you connect Supabase.");
      return;
    }
    try {
      const { data: reelsOwned, error: reelsError } = await supabase
        .from("reels")
        .select("video_path, thumbnail_path")
        .eq("user_id", currentUser.id);
      if (reelsError) throw reelsError;
      const { data: avatars, error: avatarError } = await supabase.storage.from("avatars").list(currentUser.id, { limit: 1000 });
      if (avatarError) throw avatarError;
      const videos = (reelsOwned || []).map((reel) => reel.video_path);
      const thumbnails = (reelsOwned || []).map((reel) => reel.thumbnail_path).filter((path): path is string => Boolean(path));
      const avatarPaths = (avatars || []).map((file) => `${currentUser.id}/${file.name}`);
      const cleanup = await Promise.all([
        videos.length ? supabase.storage.from("reels").remove(videos) : Promise.resolve({ error: null }),
        thumbnails.length ? supabase.storage.from("thumbnails").remove(thumbnails) : Promise.resolve({ error: null }),
        avatarPaths.length ? supabase.storage.from("avatars").remove(avatarPaths) : Promise.resolve({ error: null })
      ]);
      const cleanupError = cleanup.find((result) => result.error)?.error;
      if (cleanupError) throw cleanupError;
      const { error } = await supabase.rpc("delete_own_account");
      if (error) throw error;
      await supabase.auth.signOut();
      router.replace("/login?deleted=1");
      router.refresh();
    } catch (error) {
      console.error("Could not delete account.", error);
      flash(error instanceof Error ? `Could not delete account: ${error.message}` : "Could not delete account.");
    }
  }, [currentUser.id, flash, router, supabase, supabaseConfigured]);

  const copyLink = useCallback((customUrl?: string, label = "Link copied to clipboard") => {
    if (!navigator.clipboard) {
      flash("Copy is unavailable. Use your browser address bar.");
      return;
    }
    navigator.clipboard.writeText(customUrl || window.location.href).then(
      () => flash(label),
      () => flash("Could not copy the link. Try your browser address bar.")
    );
  }, [flash]);

  const openShareSheet = useCallback((target: ShareTarget) => {
    setShareTarget(target);
  }, []);

  const closeShareSheet = useCallback(() => {
    setShareTarget(null);
  }, []);

  const copyShareTargetLink = useCallback(
    (target: ShareTarget) => {
      const url =
        target.kind === "post"
          ? `${window.location.origin}/post/${encodeURIComponent(target.post.id)}`
          : `${window.location.origin}/reels/${encodeURIComponent(target.reel.id)}`;
      copyLink(url, target.kind === "post" ? "Post link copied" : "Reel link copied");
    },
    [copyLink]
  );

  const shareTargetToOtherApps = useCallback(
    async (target: ShareTarget) => {
      const url =
        target.kind === "post"
          ? `${window.location.origin}/post/${encodeURIComponent(target.post.id)}`
          : `${window.location.origin}/reels/${encodeURIComponent(target.reel.id)}`;
      const title =
        target.kind === "post"
          ? `Orbit post by ${target.post.person.name}`
          : `Orbit reel by ${target.reel.person.name}`;
      const text =
        target.kind === "post"
          ? target.post.text || `Check out this post by ${target.post.person.name}`
          : target.reel.caption || `Watch this reel by ${target.reel.person.name}`;

      if (navigator.share) {
        try {
          await navigator.share({ title, text, url });
          flash("Shared");
          return;
        } catch (error) {
          if (error instanceof Error && error.name === "AbortError") return;
        }
      }
      copyLink(url, target.kind === "post" ? "Post link copied" : "Reel link copied");
    },
    [copyLink, flash]
  );

  const sendShareToRecipients = useCallback(
    async (target: ShareTarget, recipients: Person[], rawNote: string): Promise<boolean> => {
      const cleanNote = rawNote.trim().slice(0, 4000);
      const uniqueRecipients = Array.from(
        new Map(
          recipients
            .filter((person) => person.handle !== currentUser.handle && (!person.id || person.id !== currentUser.id))
            .map((person) => [person.id || person.handle, person])
        ).values()
      );
      if (!uniqueRecipients.length) {
        flash("Select at least one person to send to.");
        return false;
      }

      const previewLabel = target.kind === "post" ? "Sent a post" : "Sent a reel";
      const sharedPostPreview: SharedPostPreview | null =
        target.kind === "post"
          ? {
              id: target.post.id,
              authorName: target.post.person.name,
              authorHandle: target.post.person.handle,
              authorAvatar: target.post.person.avatar,
              text: target.post.text,
              mediaUrl: target.post.image || target.post.video,
              mediaType: target.post.video ? "video" : target.post.image ? "image" : null,
              feeling: target.post.feeling || null
            }
          : null;
      const sharedReelPreview: SharedReelPreview | null =
        target.kind === "reel"
          ? {
              id: target.reel.id,
              authorName: target.reel.person.name,
              authorHandle: target.reel.person.handle,
              authorAvatar: target.reel.person.avatar,
              caption: target.reel.caption,
              posterUrl: target.reel.poster
            }
          : null;

      if (!supabaseConfigured) {
        const nowIso = new Date().toISOString();
        setChats((prev) => {
          let next = [...prev];
          for (const recipient of uniqueRecipients) {
            const msg: ChatMessage = {
              id: `dm-share-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              from: "me",
              text: cleanNote,
              createdAt: nowIso,
              messageType: target.kind === "post" ? "post_share" : "reel_share",
              sharedPostId: target.kind === "post" ? target.post.id : null,
              sharedReelId: target.kind === "reel" ? target.reel.id : null,
              sharedPost: sharedPostPreview,
              sharedReel: sharedReelPreview
            };
            const idx = next.findIndex(
              (c) => (recipient.id && c.person.id === recipient.id) || c.person.handle === recipient.handle
            );
            if (idx >= 0) {
              const updatedChat: Chat = {
                ...next[idx],
                preview: previewLabel,
                time: "just now",
                messages: [...next[idx].messages, msg]
              };
              next = [updatedChat, ...next.filter((_, i) => i !== idx)];
            } else {
              next = [
                {
                  id: `demo-chat-${recipient.handle}`,
                  person: recipient,
                  preview: previewLabel,
                  time: "just now",
                  unread: false,
                  messages: [msg]
                },
                ...next
              ];
            }
          }
          return next;
        });
        flash(`Sent to ${uniqueRecipients.length} ${uniqueRecipients.length === 1 ? "person" : "people"}`);
        return true;
      }

      if (!supabase || !currentUser.id) {
        flash("Log in before sharing to inbox.");
        return false;
      }

      let sentCount = 0;
      let lastError = "";
      for (const recipient of uniqueRecipients) {
        try {
          if (!recipient.id) throw new Error(`${recipient.name} is unavailable for messaging.`);
          let conversationId =
            chats.find((c) => c.person.id === recipient.id || c.person.handle === recipient.handle)?.id || null;

          if (!conversationId) {
            const { data: createdId, error: convError } = await supabase.rpc("create_conversation_with", {
              target_user: recipient.id
            });
            if (convError) throw convError;
            conversationId = typeof createdId === "string" ? createdId : null;
          }
          if (!conversationId) throw new Error("Could not open conversation.");

          const { error: msgError } = await supabase.from("messages").insert({
            conversation_id: conversationId,
            sender_id: currentUser.id,
            body: cleanNote,
            message_type: target.kind === "post" ? "post_share" : "reel_share",
            shared_post_id: target.kind === "post" ? target.post.id : null,
            shared_reel_id: target.kind === "reel" ? target.reel.id : null
          });
          if (msgError) throw msgError;
          sentCount += 1;
        } catch (error) {
          console.error("Failed sharing to recipient.", recipient.handle, error);
          lastError = error instanceof Error ? error.message : "Share failed.";
        }
      }

      if (sentCount > 0) {
        await loadChats();
        if (sentCount === uniqueRecipients.length) {
          flash(`Sent to ${sentCount} ${sentCount === 1 ? "person" : "people"}`);
          return true;
        }
        flash(`Sent to ${sentCount}/${uniqueRecipients.length}. ${lastError}`);
        return true;
      }

      flash(lastError || "Could not send shared message.");
      return false;
    },
    [chats, currentUser.handle, currentUser.id, flash, loadChats, supabase, supabaseConfigured]
  );

  const sharePost = useCallback(async (post: Post) => {
    openShareSheet({ kind: "post", post });
  }, [openShareSheet]);

  const shareReel = useCallback(async (reel: Reel) => {
    openShareSheet({ kind: "reel", reel });
  }, [openShareSheet]);

  const isFollowingUser = useCallback((handle: string) => following.includes(handle), [following]);
  const isFollowRequested = useCallback((handle: string) => followRequests.includes(handle), [followRequests]);
  const followLabel = useCallback(
    (handle: string) => (isFollowingUser(handle) ? "Following" : isFollowRequested(handle) ? "Requested" : "Follow"),
    [isFollowRequested, isFollowingUser]
  );

  const value: OrbitContextValue = {
    supabaseConfigured,
    authLoading,
    currentUser,
    darkMode,
    setDarkMode,
    posts,
    postsLoading,
    postComments,
    reels,
    reelsLoading,
    hasMoreReels,
    loadMoreReels,
    stories,
    storiesLoading,
    seenStoryIds,
    markStorySeen,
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
    chatsLoading,
    notifications,
    following,
    followRequests,
    incomingFollowRequests,
    followCounts,
    suggestedPeople,
    recentSearches,
    search,
    setSearch,
    searchType,
    setSearchType,
    toast,
    flash,
    storyOpen,
    setStoryOpen,
    editingProfile,
    setEditingProfile,
    profileBusy,
    uploadFile,
    setUploadFile,
    isFollowingUser,
    isFollowRequested,
    followLabel,
    toggleLike,
    toggleSave,
    publishPost,
    submitPostComment,
    toggleReelLike,
    toggleReelSave,
    submitReelComment,
    toggleCommentLike,
    editReelComment,
    deleteReelComment,
    editReel,
    deleteReel,
    reportReel,
    blockReelAuthor,
    publishReel,
    toggleFollow,
    respondToFollowRequest,
    markNotificationsRead,
    saveRecentSearch,
    clearRecentSearches,
    sendMessage,
    replyToStory,
    markConversationRead,
    removeChatFromInbox,
    searchPeopleForInbox,
    startConversationWithUser,
    saveProfile,
    fetchPostById,
    fetchReelById,
    fetchProfileByUsername,
    logOut,
    deleteAccount,
    copyLink,
    shareTarget,
    openShareSheet,
    closeShareSheet,
    sendShareToRecipients,
    copyShareTargetLink,
    shareTargetToOtherApps,
    sharePost,
    shareReel,
    userSettings,
    settingsLoading,
    updateSettings,
    blockedUsers,
    blockUser,
    unblockUser,
    mutedUsers,
    muteUser,
    unmuteUser,
    closeFriends,
    toggleCloseFriend,
    restrictedUsers,
    toggleRestrictUser,
    hiddenWords,
    addHiddenWord,
    removeHiddenWord,
    toggleHiddenWordScope,
    containsHiddenWord,
    reportModalOpen,
    setReportModalOpen,
    submitProblemReport,
    changePassword,
    fetchArchivedStories
  };

  return <OrbitContext.Provider value={value}>{children}</OrbitContext.Provider>;
}

export function useOrbit() {
  const ctx = useContext(OrbitContext);
  if (!ctx) throw new Error("useOrbit must be used inside OrbitProvider");
  return ctx;
}
