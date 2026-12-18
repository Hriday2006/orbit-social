"use client";

import { ArrowRight, Image as ImageIcon, Plus, Search, Smile, Sparkles, Video, X } from "lucide-react";
import Image from "next/image";
import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Avatar } from "@/components/avatar";
import { useOrbit } from "@/lib/orbit/context";
import { groupStoriesByProfile } from "@/lib/orbit/story-groups";
import {
  ALLOWED_POST_IMAGE_TYPES,
  ALLOWED_POST_VIDEO_TYPES,
  FEELING_OPTIONS,
  MAX_POST_MEDIA_BYTES,
  type Post
} from "@/lib/orbit/types";
import { PostCard } from "./post-card";
import { SmartInput, type GiphyItem } from "./smart-input";

const EXPLORE_CATEGORIES = ["For you", "Design", "Photography", "Travel", "Culture"] as const;
type ExploreCategory = (typeof EXPLORE_CATEGORIES)[number];

const EXPLORE_MATCHERS: Record<Exclude<ExploreCategory, "For you">, string[]> = {
  Design: ["design", "ui", "ux", "typography", "studio", "craft", "architecture", "color"],
  Photography: ["photography", "photo", "camera", "film", "frame", "frames", "35mm", "light", "softlife"],
  Travel: ["travel", "weekendwandering", "hike", "trail", "ridge", "outside", "weekend", "coastal"],
  Culture: ["culture", "currentlyreading", "books", "bookshop", "essay", "music", "cafe", "art"]
};

function matchesExploreCategory(post: Post, category: ExploreCategory): boolean {
  if (category === "For you") return true;
  const keywords = EXPLORE_MATCHERS[category];
  const tags = (post.hashtags || []).map((t) => t.toLowerCase());
  const haystack = `${post.text} ${post.feeling || ""} ${tags.join(" ")}`.toLowerCase();
  return keywords.some((kw) => tags.includes(kw) || haystack.includes(kw));
}

export function FeedView({ mode }: { mode: "home" | "explore" }) {
  const {
    currentUser,
    posts,
    postsLoading,
    stories,
    seenStoryIds,
    mutedUsers,
    blockedUsers,
    openStoryViewer,
    setAllStoriesOpen,
    setAddStoryModalOpen,
    publishPost,
    flash
  } = useOrbit();

  const [draft, setDraft] = useState("");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreviewUrl, setMediaPreviewUrl] = useState<string | null>(null);
  const [mediaKind, setMediaKind] = useState<"image" | "video" | null>(null);
  const [selectedGif, setSelectedGif] = useState<GiphyItem | null>(null);
  const [feeling, setFeeling] = useState<string | null>(null);
  const [feelingMenuOpen, setFeelingMenuOpen] = useState(false);
  const [customFeeling, setCustomFeeling] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [selectedTag, setSelectedTag] = useState<ExploreCategory>("For you");

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (mediaPreviewUrl) URL.revokeObjectURL(mediaPreviewUrl);
    };
  }, [mediaPreviewUrl]);

  const clearMedia = () => {
    if (mediaPreviewUrl) URL.revokeObjectURL(mediaPreviewUrl);
    setMediaPreviewUrl(null);
    setMediaFile(null);
    setMediaKind(null);
    setSelectedGif(null);
  };

  const handleSelectImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!ALLOWED_POST_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_POST_IMAGE_TYPES)[number])) {
      flash("Choose a JPG, PNG, WebP, AVIF, or GIF image.");
      return;
    }
    if (file.size > MAX_POST_MEDIA_BYTES) {
      flash("Choose an image smaller than 50 MB.");
      return;
    }
    if (mediaPreviewUrl) URL.revokeObjectURL(mediaPreviewUrl);
    setSelectedGif(null);
    setMediaFile(file);
    setMediaPreviewUrl(URL.createObjectURL(file));
    setMediaKind("image");
  };

  const handleSelectVideo = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!ALLOWED_POST_VIDEO_TYPES.includes(file.type as (typeof ALLOWED_POST_VIDEO_TYPES)[number])) {
      flash("Choose an MP4, WebM, or MOV video file.");
      return;
    }
    if (file.size > MAX_POST_MEDIA_BYTES) {
      flash("Choose a video smaller than 50 MB.");
      return;
    }
    if (mediaPreviewUrl) URL.revokeObjectURL(mediaPreviewUrl);
    setSelectedGif(null);
    setMediaFile(file);
    setMediaPreviewUrl(URL.createObjectURL(file));
    setMediaKind("video");
  };

  const handlePublish = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    if ((!draft.trim() && !mediaFile && !feeling && !selectedGif) || publishing) return;
    setPublishing(true);
    try {
      const ok = await publishPost({ text: draft, file: mediaFile, feeling, gifUrl: selectedGif?.url || null });
      if (ok) {
        setDraft("");
        clearMedia();
        setFeeling(null);
        setFeelingMenuOpen(false);
        setCustomFeeling("");
      }
    } finally {
      setPublishing(false);
    }
  };

  const visibleStories = useMemo(() => {
    const hiddenStoryHandles = new Set([
      ...blockedUsers.map((p) => p.handle),
      ...mutedUsers.filter((m) => m.muteStories).map((m) => m.person.handle)
    ]);
    return stories.filter((story) => !hiddenStoryHandles.has(story.person.handle));
  }, [blockedUsers, mutedUsers, stories]);

  const { ownGroup: ownStoryGroup, otherGroups: otherStoryGroups, allGroups: allStoryGroups } = useMemo(
    () => groupStoriesByProfile(visibleStories, seenStoryIds, currentUser),
    [currentUser, seenStoryIds, visibleStories]
  );

  const displayedPosts = useMemo(() => {
    const hiddenPostHandles = new Set([
      ...blockedUsers.map((p) => p.handle),
      ...mutedUsers.filter((m) => m.mutePosts).map((m) => m.person.handle)
    ]);
    const unmuted = posts.filter((post) => !hiddenPostHandles.has(post.person.handle));
    if (mode !== "explore") return unmuted;
    return unmuted.filter((post) => matchesExploreCategory(post, selectedTag));
  }, [blockedUsers, mode, mutedUsers, posts, selectedTag]);

  const canShare = Boolean(draft.trim() || mediaFile || feeling || selectedGif);

  return (
    <>
      {mode === "home" && (
        <section className="stories-section">
          <div className="section-heading">
            <span>Stories</span>
            <button type="button" onClick={() => setAllStoriesOpen(true)}>
              See all ({visibleStories.length}) <ArrowRight size={14} />
            </button>
          </div>
          <div className="stories-row">
            {ownStoryGroup ? (
              <div className="story add-story">
                <span className={`story-ring ${ownStoryGroup.allSeen ? "seen" : ""}`}>
                  <button
                    type="button"
                    className="story-ring-trigger"
                    onClick={() => openStoryViewer(ownStoryGroup.stories, ownStoryGroup.firstUnseenIndex)}
                    aria-label={`View your stories (${ownStoryGroup.stories.length})`}
                  >
                    <Image src={currentUser.avatar} alt={currentUser.name} width={100} height={100} unoptimized />
                  </button>
                  <button
                    type="button"
                    className="own-story-add-btn"
                    onClick={() => setAddStoryModalOpen(true)}
                    aria-label="Add another story"
                    title="Add another story"
                  >
                    <Plus size={12} />
                  </button>
                </span>
                <span>Your story</span>
              </div>
            ) : (
              <button type="button" className="story add-story" onClick={() => setAddStoryModalOpen(true)}>
                <span className="story-ring own-story">
                  <Image src={currentUser.avatar} alt={currentUser.name} width={100} height={100} unoptimized />
                  <i><Plus size={14} /></i>
                </span>
                <span>Your story</span>
              </button>
            )}

            {otherStoryGroups.slice(0, 5).map((group) => (
              <button
                type="button"
                className="story"
                key={group.key}
                onClick={() => openStoryViewer(group.stories, group.firstUnseenIndex)}
              >
                <span className={`story-ring ${group.allSeen ? "seen" : ""}`}>
                  <Image src={group.person.avatar} alt={group.person.name} width={100} height={100} unoptimized />
                </span>
                <span>{group.person.name.split(" ")[0]}</span>
              </button>
            ))}

            {allStoryGroups.length > 0 && (
              <button type="button" className="story more-stories" onClick={() => setAllStoriesOpen(true)}>
                <span className="more-story-ring"><ArrowRight size={17} /></span>
                <span>More</span>
              </button>
            )}
          </div>
        </section>
      )}

      {mode === "home" && (
        <form className="composer card" onSubmit={(event) => void handlePublish(event)}>
          <div className="composer-top">
            <Avatar src={currentUser.avatar} alt={currentUser.name} />
            <div className="composer-input-wrap">
              <SmartInput
                multiline
                rows={2}
                value={draft}
                onChange={setDraft}
                placeholder={`What's on your mind, ${currentUser.name.split(" ")[0]}?`}
                maxLength={2000}
                selectedGif={selectedGif}
                showInlineGifPreview={false}
                onSelectGif={(gif) => {
                  if (gif) {
                    if (mediaPreviewUrl) URL.revokeObjectURL(mediaPreviewUrl);
                    setMediaFile(null);
                    setMediaPreviewUrl(null);
                    setMediaKind(null);
                  }
                  setSelectedGif(gif);
                }}
                onSubmit={() => void handlePublish()}
              />
              {feeling && (
                <div className="composer-feeling-pill">
                  <span>Feeling {feeling}</span>
                  <button type="button" onClick={() => setFeeling(null)} aria-label="Remove feeling">
                    <X size={12} />
                  </button>
                </div>
              )}
            </div>
          </div>

          {(mediaPreviewUrl || selectedGif) && (
            <div className="composer-media-preview">
              {mediaPreviewUrl && mediaKind === "video" ? (
                <video src={mediaPreviewUrl} controls playsInline muted />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={mediaPreviewUrl || selectedGif?.url}
                  alt={selectedGif?.title || "Selected upload preview"}
                />
              )}
              <button type="button" className="composer-media-remove" onClick={clearMedia} aria-label="Remove attachment">
                <X size={14} />
              </button>
            </div>
          )}

          {feelingMenuOpen && (
            <div className="feeling-picker">
              <div className="feeling-options">
                {FEELING_OPTIONS.map((option) => (
                  <button
                    type="button"
                    key={option}
                    className={feeling === option ? "selected" : ""}
                    onClick={() => {
                      setFeeling(option);
                      setFeelingMenuOpen(false);
                    }}
                  >
                    {option}
                  </button>
                ))}
              </div>
              <div className="feeling-custom-row">
                <input
                  value={customFeeling}
                  maxLength={50}
                  onChange={(event) => setCustomFeeling(event.target.value)}
                  placeholder="Or type a custom feeling..."
                />
                <button
                  type="button"
                  className="outline-button"
                  disabled={!customFeeling.trim()}
                  onClick={() => {
                    setFeeling(customFeeling.trim());
                    setCustomFeeling("");
                    setFeelingMenuOpen(false);
                  }}
                >
                  Apply
                </button>
              </div>
            </div>
          )}

          <input
            ref={imageInputRef}
            className="visually-hidden-input"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
            onChange={handleSelectImage}
          />
          <input
            ref={videoInputRef}
            className="visually-hidden-input"
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            onChange={handleSelectVideo}
          />

          <div className="composer-bottom">
            <div className="composer-tools">
              <button type="button" onClick={() => imageInputRef.current?.click()}>
                <ImageIcon size={17} />
                <span>Photo</span>
              </button>
              <button type="button" onClick={() => videoInputRef.current?.click()}>
                <Video size={17} />
                <span>Video</span>
              </button>
              <button type="button" onClick={() => setFeelingMenuOpen((open) => !open)}>
                <Smile size={17} />
                <span>Feeling</span>
              </button>
            </div>
            <button className="primary-button publish-button" type="submit" disabled={!canShare || publishing}>
              <span>{publishing ? "Sharing..." : "Share"}</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </form>
      )}

      {mode === "explore" && (
        <div className="explore-intro card">
          <div className="explore-icon"><Sparkles size={20} /></div>
          <div>
            <b>A little inspiration for your feed</b>
            <p>
              {selectedTag === "For you"
                ? "Discover good things from people around Orbit."
                : `Showing posts in ${selectedTag} (${displayedPosts.length}).`}
            </p>
          </div>
        </div>
      )}

      <section className="feed">
        {mode === "explore" && (
          <div className="explore-tags" role="tablist" aria-label="Explore topics">
            {EXPLORE_CATEGORIES.map((tag) => (
              <button
                type="button"
                role="tab"
                aria-selected={selectedTag === tag}
                key={tag}
                className={selectedTag === tag ? "selected" : ""}
                onClick={() => setSelectedTag(tag)}
              >
                {tag}
              </button>
            ))}
          </div>
        )}

        {postsLoading && !posts.length ? (
          <div className="post-loading card" role="status">Loading your feed...</div>
        ) : displayedPosts.length ? (
          displayedPosts.map((post) => <PostCard key={post.id} post={post} />)
        ) : (
          <div className="empty-state card">
            <span className="empty-icon"><Search size={22} /></span>
            <b>{mode === "explore" && selectedTag !== "For you" ? `No ${selectedTag} posts yet` : "No posts found"}</b>
            <p>
              {mode === "explore" && selectedTag !== "For you"
                ? `Share a post with #${selectedTag.toLowerCase()} or switch back to For you.`
                : "Share the first moment from the composer or check back a little later."}
            </p>
            {mode === "explore" && selectedTag !== "For you" && (
              <button type="button" className="outline-button" onClick={() => setSelectedTag("For you")}>
                Show For you
              </button>
            )}
          </div>
        )}

        {mode === "home" && (
          <div className="feed-end">
            <span>✳</span>
            <b>You’re all caught up</b>
            <small>That’s everything for now. Take a little breather.</small>
          </div>
        )}
      </section>
    </>
  );
}
