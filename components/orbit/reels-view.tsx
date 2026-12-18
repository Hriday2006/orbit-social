"use client";

import { ArrowLeft, ArrowRight, Bookmark, Heart, MessageCircle, MoreHorizontal, Plus, Send, Video } from "lucide-react";
import Link from "next/link";
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/avatar";
import { SmartInput, type GiphyItem } from "./smart-input";
import { useOrbit } from "@/lib/orbit/context";
import { formatCount, type Reel } from "@/lib/orbit/types";

export function ReelsView({ focusReelId }: { focusReelId?: string }) {
  const {
    currentUser,
    reels,
    reelsLoading,
    hasMoreReels,
    loadMoreReels,
    fetchReelById,
    setUploadFile,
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
    toggleFollow,
    isFollowingUser,
    isFollowRequested,
    followLabel,
    shareReel,
    userSettings,
    containsHiddenWord,
    mutedUsers,
    blockedUsers,
    flash
  } = useOrbit();

  const [openReelComments, setOpenReelComments] = useState<string[]>(focusReelId ? [focusReelId] : []);
  const [reelCommentDraft, setReelCommentDraft] = useState<Record<string, string>>({});
  const [reelCommentGif, setReelCommentGif] = useState<Record<string, GiphyItem | null>>({});
  const [replyingTo, setReplyingTo] = useState<Record<string, string>>({});
  const [reelMenuId, setReelMenuId] = useState<string | null>(null);
  const [heartAnimation, setHeartAnimation] = useState<string | null>(null);
  const [checkedRemoteId, setCheckedRemoteId] = useState<string | null>(null);

  const lastReelTapRef = useRef<Record<string, number>>({});
  const touchDoubleTapRef = useRef(false);

  const hasFocusedReel = focusReelId ? reels.some((item) => item.id === focusReelId) : false;
  const checkedRemote = !focusReelId || hasFocusedReel || checkedRemoteId === focusReelId;

  useEffect(() => {
    if (!focusReelId || reelsLoading || hasFocusedReel) return;
    let active = true;
    void fetchReelById(focusReelId).finally(() => {
      if (active) setCheckedRemoteId(focusReelId);
    });
    return () => {
      active = false;
    };
  }, [fetchReelById, focusReelId, hasFocusedReel, reelsLoading]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target instanceof HTMLVideoElement) {
            const video = entry.target;
            if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
              document.querySelectorAll<HTMLVideoElement>(".reel-video").forEach((otherVideo) => {
                if (otherVideo !== video) otherVideo.pause();
              });
              void video.play().catch(() => undefined);
            } else {
              video.pause();
            }
          } else if (!focusReelId && entry.isIntersecting && hasMoreReels) {
            void loadMoreReels();
          }
        }
      },
      { threshold: [0, 0.6] }
    );
    document.querySelectorAll<HTMLVideoElement>(".reel-video").forEach((video) => observer.observe(video));
    const lastReel = document.querySelector(".reel-card:last-of-type");
    if (lastReel) observer.observe(lastReel);
    return () => observer.disconnect();
  }, [focusReelId, hasMoreReels, loadMoreReels, reels]);

  const uploadReel = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["video/mp4", "video/webm", "video/quicktime"].includes(file.type)) {
      flash("Choose an MP4, WebM, or MOV video file.");
      event.target.value = "";
      return;
    }
    if (file.size > 100 * 1024 * 1024) {
      flash("Choose a video smaller than 100 MB.");
      event.target.value = "";
      return;
    }
    setUploadFile(file);
    event.target.value = "";
  };

  const animateDoubleTapLike = (id: string) => {
    const reel = reels.find((item) => item.id === id);
    if (reel && !reel.liked) void toggleReelLike(id);
    setHeartAnimation(id);
    window.setTimeout(() => setHeartAnimation(null), 850);
  };

  const handleReelTouch = (id: string, now: number) => {
    const previousTap = lastReelTapRef.current[id] || 0;
    lastReelTapRef.current[id] = now;
    if (now - previousTap < 320) {
      touchDoubleTapRef.current = true;
      animateDoubleTapLike(id);
      window.setTimeout(() => {
        touchDoubleTapRef.current = false;
      }, 500);
    }
  };

  const handleCommentSubmit = async (event: FormEvent<HTMLFormElement> | null, reelId: string) => {
    event?.preventDefault();
    const text = reelCommentDraft[reelId]?.trim() || "";
    const gif = reelCommentGif[reelId] || null;
    if (!text && !gif) return;
    const ok = await submitReelComment(reelId, text, replyingTo[reelId] || null, gif?.url || null);
    if (ok) {
      setReelCommentDraft((items) => ({ ...items, [reelId]: "" }));
      setReelCommentGif((items) => ({ ...items, [reelId]: null }));
      setReplyingTo((items) => {
        const updated = { ...items };
        delete updated[reelId];
        return updated;
      });
    }
  };

  const visibleReels: Reel[] = (focusReelId ? reels.filter((item) => item.id === focusReelId) : reels).filter(
    (reel) =>
      !blockedUsers.some((b) => b.handle === reel.person.handle) &&
      !mutedUsers.some((m) => m.mutePosts && m.person.handle === reel.person.handle)
  );

  return (
    <section className="reels-page">
      <div className="reels-heading">
        <div>
          <span className="eyebrow">SHORT, SWEET, LOOPING</span>
          <h2>{focusReelId ? "Reel" : "Reels"}</h2>
          <p>{focusReelId ? "Shared moment from Orbit." : "Little moments from around Orbit."}</p>
        </div>
        {focusReelId ? (
          <Link className="outline-button detail-back-link" href="/reels">
            <ArrowLeft size={14} /> All reels
          </Link>
        ) : (
          <label className="primary-button reel-upload-button">
            <Plus size={16} /> Create reel
            <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={uploadReel} />
          </label>
        )}
      </div>

      {reelsLoading && !visibleReels.length ? (
        <div className="reel-skeleton card"><span /><i /><i /></div>
      ) : null}

      {visibleReels.map((reel) => (
        <article className="reel-card card" id={reel.id} key={reel.id}>
          <div className="reel-video-wrap">
            <video
              className="reel-video"
              src={reel.video}
              poster={reel.poster}
              controls
              playsInline
              loop
              muted
              preload="metadata"
              aria-label={`Reel by ${reel.person.name}`}
              onTouchEnd={(event) => handleReelTouch(reel.id, event.timeStamp)}
              onDoubleClick={() => {
                if (!touchDoubleTapRef.current) animateDoubleTapLike(reel.id);
              }}
            />
            {heartAnimation === reel.id && <Heart className="reel-heart-animation" size={76} fill="currentColor" />}
            <div className="reel-creator">
              <Link className="reel-creator-link" href={`/profile/${encodeURIComponent(reel.person.handle)}`}>
                <Avatar src={reel.person.avatar} alt={reel.person.name} />
                <span>
                  <b>{reel.person.name}</b>
                  <small>@{reel.person.handle}</small>
                </span>
              </Link>
              {reel.person.id !== currentUser.id && (
                <button
                  type="button"
                  className={`reel-follow ${isFollowingUser(reel.person.handle) ? "following" : isFollowRequested(reel.person.handle) ? "requested" : ""}`}
                  onClick={() => void toggleFollow(reel.person.handle, reel.person)}
                >
                  {followLabel(reel.person.handle)}
                </button>
              )}
            </div>
          </div>

          <div className="reel-copy">
            <p>{reel.caption}</p>
            {Boolean(reel.hashtags?.length) && (
              <div className="reel-hashtags">
                {reel.hashtags?.map((tag) => (
                  <Link key={tag} href={`/search?q=${encodeURIComponent(`#${tag}`)}&type=Hashtags`}>
                    #{tag}
                  </Link>
                ))}
              </div>
            )}
            <small>
              {reel.unlockAt && new Date(reel.unlockAt) > new Date()
                ? `🔒 Opens ${new Date(reel.unlockAt).toLocaleString()}`
                : `♫ original audio · ${reel.person.handle}`}
            </small>
          </div>

          <div className="reel-actions">
            <button
              type="button"
              className={reel.liked ? "liked" : ""}
              onClick={() => void toggleReelLike(reel.id)}
              aria-label={reel.liked ? "Unlike reel" : "Like reel"}
            >
              <Heart size={19} fill={reel.liked ? "currentColor" : "none"} />
              {!userSettings.hideLikeCounts && formatCount(reel.likes)}
            </button>
            <button
              type="button"
              onClick={() =>
                setOpenReelComments((items) =>
                  items.includes(reel.id) ? items.filter((id) => id !== reel.id) : [...items, reel.id]
                )
              }
              aria-expanded={openReelComments.includes(reel.id)}
            >
              <MessageCircle size={19} />
              {reel.comments.length}
            </button>
            <button
              type="button"
              className={`reel-save ${reel.saved ? "saved" : ""}`}
              onClick={() => void toggleReelSave(reel.id)}
              aria-label={reel.saved ? "Unsave reel" : "Save reel"}
            >
              <Bookmark size={18} fill={reel.saved ? "currentColor" : "none"} />
            </button>
            <button type="button" className="reel-share" onClick={() => void shareReel(reel)} aria-label="Share reel">
              <Send size={18} />
            </button>
            <button
              type="button"
              className="icon-button"
              onClick={() => setReelMenuId(reelMenuId === reel.id ? null : reel.id)}
              aria-label="Reel options"
            >
              <MoreHorizontal size={19} />
            </button>
          </div>

          {reelMenuId === reel.id && (
            <div className="reel-menu">
              {reel.person.id === currentUser.id ? (
                <>
                  <button type="button" onClick={() => { setReelMenuId(null); void editReel(reel); }}>
                    Edit caption
                  </button>
                  <button type="button" className="danger-action" onClick={() => { setReelMenuId(null); void deleteReel(reel); }}>
                    Delete reel
                  </button>
                </>
              ) : (
                <>
                  <button type="button" onClick={() => { setReelMenuId(null); void reportReel(reel); }}>
                    Report reel
                  </button>
                  <button type="button" className="danger-action" onClick={() => { setReelMenuId(null); void blockReelAuthor(reel); }}>
                    Block @{reel.person.handle}
                  </button>
                </>
              )}
            </div>
          )}

          {openReelComments.includes(reel.id) && (() => {
            const visibleComments = reel.comments.filter((c) => !containsHiddenWord(c.body, "comments"));
            const filteredCount = reel.comments.length - visibleComments.length;
            return (
              <div className="reel-comments">
                {visibleComments.map((comment) => (
                  <div className={`reel-comment ${comment.parentId ? "reply" : ""}`} key={comment.id}>
                    <p className="comment">
                      <b>{comment.name}</b> {comment.body}
                    </p>
                    {comment.gifUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className="comment-gif" src={comment.gifUrl} alt="GIF comment" loading="lazy" />
                    )}
                    <div className="reel-comment-actions">
                      <button
                        type="button"
                        className={comment.liked ? "liked" : ""}
                        onClick={() => void toggleCommentLike(reel.id, comment)}
                        aria-label={comment.liked ? "Unlike comment" : "Like comment"}
                      >
                        <Heart size={12} fill={comment.liked ? "currentColor" : "none"} />
                        {!userSettings.hideLikeCounts && (comment.likes || "")}
                      </button>
                      <button type="button" onClick={() => setReplyingTo((items) => ({ ...items, [reel.id]: comment.id }))}>
                        Reply
                      </button>
                      {comment.userId === currentUser.id && (
                        <>
                          <button type="button" onClick={() => void editReelComment(reel.id, comment)}>Edit</button>
                          <button type="button" onClick={() => void deleteReelComment(reel.id, comment)}>Delete</button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
                {filteredCount > 0 && (
                  <p className="no-comments">{filteredCount} {filteredCount === 1 ? "comment" : "comments"} filtered by hidden words.</p>
                )}
                {!visibleComments.length && !filteredCount && <p className="no-comments">Start the conversation.</p>}
              {replyingTo[reel.id] && (
                <div className="replying-to">
                  Replying to {reel.comments.find((comment) => comment.id === replyingTo[reel.id])?.name}
                  <button
                    type="button"
                    onClick={() =>
                      setReplyingTo((items) => {
                        const updated = { ...items };
                        delete updated[reel.id];
                        return updated;
                      })
                    }
                  >
                    Cancel
                  </button>
                </div>
              )}
              <form className="comment-form" onSubmit={(event) => void handleCommentSubmit(event, reel.id)}>
                <Avatar className="avatar tiny-avatar" src={currentUser.avatar} alt={currentUser.name} />
                <SmartInput
                  value={reelCommentDraft[reel.id] || ""}
                  onChange={(val) => setReelCommentDraft((items) => ({ ...items, [reel.id]: val }))}
                  placeholder={replyingTo[reel.id] ? "Write a reply..." : "Add a comment..."}
                  maxLength={1000}
                  selectedGif={reelCommentGif[reel.id] || null}
                  onSelectGif={(gif) => setReelCommentGif((items) => ({ ...items, [reel.id]: gif }))}
                  onSubmit={() => void handleCommentSubmit(null, reel.id)}
                />
                <button
                  type="submit"
                  aria-label="Post comment"
                  disabled={!(reelCommentDraft[reel.id] || "").trim() && !reelCommentGif[reel.id]}
                >
                  <ArrowRight size={16} />
                </button>
              </form>
            </div>
            );
          })()}
        </article>
      ))}

      {!reelsLoading && !visibleReels.length && (!focusReelId || checkedRemote) && (
        <div className="empty-state card">
          <span className="empty-icon"><Video size={22} /></span>
          <b>{focusReelId ? "Reel not found" : "No reels yet"}</b>
          <p>{focusReelId ? "This reel may have been removed or is not available." : "Share a short video to start your reel feed."}</p>
          {focusReelId && <Link className="primary-button" href="/reels">Browse all reels</Link>}
        </div>
      )}

      {reelsLoading && visibleReels.length > 0 && (
        <div className="reels-loading" role="status">Loading more reels...</div>
      )}
    </section>
  );
}
