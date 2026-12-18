"use client";

import { Activity, Bookmark, Heart, MessageCircle, Search, Sparkles } from "lucide-react";
import Link from "next/link";
import { useOrbit } from "@/lib/orbit/context";

export default function YourActivityPage() {
  const { currentUser, posts, reels, recentSearches, notifications } = useOrbit();

  const likedPosts = posts.filter((p) => p.liked);
  const likedReels = reels.filter((r) => r.liked);
  const myPosts = posts.filter((p) => p.person.handle === currentUser.handle);
  const myReels = reels.filter((r) => r.person.handle === currentUser.handle);

  return (
    <section className="reels-page">
      <div className="reels-heading">
        <div>
          <span className="eyebrow">YOUR ACTIVITY</span>
          <h2>Activity &amp; history</h2>
          <p>See what you’ve shared, liked, saved, and searched on Orbit.</p>
        </div>
        <Activity size={21} />
      </div>

      <div className="activity-stats-grid">
        <div className="card activity-stat-card">
          <Sparkles size={17} />
          <b>{myPosts.length + myReels.length}</b>
          <small>Posts &amp; reels shared</small>
        </div>
        <div className="card activity-stat-card">
          <Heart size={17} />
          <b>{likedPosts.length + likedReels.length}</b>
          <small>Liked items</small>
        </div>
        <div className="card activity-stat-card">
          <MessageCircle size={17} />
          <b>{notifications.length}</b>
          <small>Recent interactions</small>
        </div>
        <Link className="card activity-stat-card activity-stat-link" href="/saved">
          <Bookmark size={17} />
          <b>{posts.filter((p) => p.saved).length + reels.filter((r) => r.saved).length}</b>
          <small>Saved items</small>
        </Link>
      </div>

      <div className="saved-section">
        <h3 className="saved-section-title">
          <Heart size={15} /> Liked posts ({likedPosts.length})
        </h3>
        {likedPosts.length ? (
          <div className="saved-posts-list">
            {likedPosts.map((post) => (
              <Link className="search-post" key={post.id} href={`/post/${encodeURIComponent(post.id)}`}>
                <span>
                  <b>@{post.person.handle}</b>
                  <small>{post.text || "Liked post"}</small>
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="search-hint">Posts you like will appear here.</p>
        )}
      </div>

      <div className="saved-section">
        <h3 className="saved-section-title">
          <Search size={15} /> Recent searches ({recentSearches.length})
        </h3>
        {recentSearches.length ? (
          <div className="search-hashtags">
            {recentSearches.map((q) => (
              <Link className="outline-button" key={q} href={`/search?q=${encodeURIComponent(q)}`}>
                {q}
              </Link>
            ))}
          </div>
        ) : (
          <p className="search-hint">No recent searches stored.</p>
        )}
      </div>
    </section>
  );
}
