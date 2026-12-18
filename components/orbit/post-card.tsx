"use client";

import { ArrowRight, Bookmark, Heart, MessageCircle, MoreHorizontal, Send } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { Avatar } from "@/components/avatar";
import { useOrbit } from "@/lib/orbit/context";
import { formatCount, type Post } from "@/lib/orbit/types";
import { SmartInput, type GiphyItem } from "./smart-input";

export function PostCard({ post, detailMode = false }: { post: Post; detailMode?: boolean }) {
  const {
    currentUser,
    postComments,
    userSettings,
    containsHiddenWord,
    toggleLike,
    toggleSave,
    submitPostComment,
    setStoryOpen,
    sharePost,
    flash
  } = useOrbit();

  const [commentsOpen, setCommentsOpen] = useState(detailMode);
  const [commentText, setCommentText] = useState("");
  const [commentGif, setCommentGif] = useState<GiphyItem | null>(null);
  const allComments = postComments[post.id] || [];
  const items = allComments.filter((comment) => !containsHiddenWord(comment.body, "comments"));
  const hiddenCount = allComments.length - items.length;

  const handleCommentSubmit = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    if (!commentText.trim() && !commentGif) return;
    const ok = await submitPostComment(post.id, commentText, commentGif?.url || null);
    if (ok) {
      setCommentText("");
      setCommentGif(null);
    }
  };

  return (
    <article className="post-card card">
      <div className="post-heading">
        <Link className="post-author-link" href={`/profile/${encodeURIComponent(post.person.handle)}`}>
          <Avatar src={post.person.avatar} alt={post.person.name} />
          <div className="post-author">
            <b>{post.person.name}</b>
            <small>
              @{post.person.handle}
              <span>·</span>
              {post.time}
            </small>
          </div>
        </Link>
        {post.feeling && <span className="post-feeling-badge">is feeling {post.feeling}</span>}
        {post.tag && <span className="post-tag">#{post.tag}</span>}
        <button
          type="button"
          className="icon-button post-more"
          aria-label="More post options"
          onClick={() => flash("More post options are coming soon")}
        >
          <MoreHorizontal size={20} />
        </button>
      </div>

      {post.text ? (
        detailMode ? (
          <p className="post-text">{post.text}</p>
        ) : (
          <Link className="post-body-link" href={`/post/${encodeURIComponent(post.id)}`}>
            <p className="post-text">{post.text}</p>
          </Link>
        )
      ) : null}

      {post.video && (
        <div className="post-media-frame">
          <video className="post-video" src={post.video} controls playsInline preload="metadata" />
        </div>
      )}

      {post.image && !post.video && (
        <button
          type="button"
          className="post-image-button"
          onClick={() => setStoryOpen(post.person)}
          aria-label={`View ${post.person.name}'s photo`}
        >
          <Image className="post-image" src={post.image} alt="A moment shared on Orbit" width={1100} height={800} unoptimized />
        </button>
      )}

      <div className="post-actions">
        <button
          type="button"
          className={post.liked ? "liked" : ""}
          onClick={() => void toggleLike(post.id)}
          aria-label={post.liked ? "Unlike post" : "Like post"}
        >
          <Heart size={19} fill={post.liked ? "currentColor" : "none"} />
          {!userSettings.hideLikeCounts && <span>{formatCount(post.likes)}</span>}
        </button>
        <button
          type="button"
          className={commentsOpen ? "active-action" : ""}
          onClick={() => setCommentsOpen((open) => !open)}
          aria-expanded={commentsOpen}
        >
          <MessageCircle size={19} />
          <span>{post.comments}</span>
        </button>
        <button
          type="button"
          className="share-action"
          onClick={() => void sharePost(post)}
          aria-label="Share post"
        >
          <Send size={18} />
        </button>
        <button
          type="button"
          className={`save-action ${post.saved ? "saved" : ""}`}
          onClick={() => void toggleSave(post.id)}
          aria-label={post.saved ? "Remove saved post" : "Save post"}
        >
          <Bookmark size={19} fill={post.saved ? "currentColor" : "none"} />
        </button>
      </div>

      {commentsOpen && (
        <div className="comments-area">
          {items.map((comment) => (
            <div className="comment" key={comment.id}>
              <p>
                <b>{comment.name}</b> {comment.body}
              </p>
              {comment.gifUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="comment-gif" src={comment.gifUrl} alt="GIF comment" loading="lazy" />
              )}
            </div>
          ))}
          {hiddenCount > 0 && (
            <p className="no-comments">{hiddenCount} {hiddenCount === 1 ? "comment" : "comments"} filtered by hidden words.</p>
          )}
          {!items.length && !hiddenCount && <p className="no-comments">Start the conversation.</p>}
          <form className="comment-form" onSubmit={(event) => void handleCommentSubmit(event)}>
            <Avatar className="avatar tiny-avatar" src={currentUser.avatar} alt={currentUser.name} />
            <SmartInput
              value={commentText}
              onChange={setCommentText}
              placeholder="Write a comment..."
              maxLength={1000}
              selectedGif={commentGif}
              onSelectGif={setCommentGif}
              onSubmit={() => void handleCommentSubmit()}
            />
            <button type="submit" aria-label="Post comment" disabled={!commentText.trim() && !commentGif}>
              <ArrowRight size={16} />
            </button>
          </form>
        </div>
      )}
    </article>
  );
}
