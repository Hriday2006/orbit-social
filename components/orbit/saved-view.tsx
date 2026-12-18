"use client";

import { ArrowRight, Bookmark, Clapperboard, Heart, Video } from "lucide-react";
import Link from "next/link";
import { useOrbit } from "@/lib/orbit/context";
import { formatCount } from "@/lib/orbit/types";
import { Avatar } from "@/components/avatar";

export function SavedView() {
  const { reels, posts, reelsLoading, postsLoading, toggleSave, toggleReelSave } = useOrbit();
  const savedReels = reels.filter((reel) => reel.saved);
  const savedPosts = posts.filter((post) => post.saved);

  return (
    <section className="reels-page">
      <div className="reels-heading">
        <div>
          <span className="eyebrow">YOUR COLLECTION</span>
          <h2>Saved items</h2>
          <p>The moments you want to keep.</p>
        </div>
      </div>

      {(reelsLoading || postsLoading) && !savedReels.length && !savedPosts.length ? (
        <div className="post-loading card" role="status">Loading saved collection...</div>
      ) : null}

      {savedReels.length > 0 && (
        <div className="saved-section">
          <h3 className="saved-section-title">
            <Clapperboard size={15} /> Saved reels ({savedReels.length})
          </h3>
          {savedReels.map((reel) => (
            <article className="reel-card card" key={reel.id}>
              <div className="saved-reel-row">
                <Link className="saved-reel-link" href={`/reels/${encodeURIComponent(reel.id)}`}>
                  <Avatar src={reel.person.avatar} alt={reel.person.name} />
                  <div className="saved-reel-meta">
                    <b>{reel.person.name}</b>
                    <small>@{reel.person.handle} · <Heart size={11} /> {formatCount(reel.likes)}</small>
                    <p>{reel.caption || "Watch reel"}</p>
                  </div>
                  <ArrowRight size={16} />
                </Link>
                <button
                  type="button"
                  className="icon-button save-action saved"
                  onClick={() => void toggleReelSave(reel.id)}
                  aria-label="Remove saved reel"
                >
                  <Bookmark size={18} fill="currentColor" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {savedPosts.length > 0 && (
        <div className="saved-section">
          <h3 className="saved-section-title">
            <Bookmark size={15} /> Saved posts ({savedPosts.length})
          </h3>
          <div className="saved-posts-list">
            {savedPosts.map((post) => (
              <article className="post-card card saved-post-card" key={post.id}>
                <div className="saved-post-header">
                  <Link className="saved-post-open" href={`/post/${encodeURIComponent(post.id)}`}>
                    <div className="post-heading">
                      <Avatar src={post.person.avatar} alt={post.person.name} />
                      <div className="post-author">
                        <b>{post.person.name}</b>
                        <small>@{post.person.handle} · {post.time}</small>
                      </div>
                    </div>
                    <p className="post-text">{post.text || (post.feeling ? `Feeling ${post.feeling}` : "Shared media post")}</p>
                    <span className="saved-post-cta">
                      Open post <ArrowRight size={13} />
                    </span>
                  </Link>
                  <button
                    type="button"
                    className="icon-button save-action saved"
                    onClick={() => void toggleSave(post.id)}
                    aria-label="Remove saved post"
                  >
                    <Bookmark size={18} fill="currentColor" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {!reelsLoading && !postsLoading && !savedReels.length && !savedPosts.length && (
        <div className="empty-state card">
          <span className="empty-icon"><Video size={22} /></span>
          <b>Nothing saved yet</b>
          <p>Save reels and posts to find them here later.</p>
        </div>
      )}
    </section>
  );
}
