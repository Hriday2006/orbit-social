"use client";

import { ArrowLeft, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useOrbit } from "@/lib/orbit/context";
import { PostCard } from "./post-card";

export function PostDetailView({ postId }: { postId: string }) {
  const { posts, postsLoading, fetchPostById } = useOrbit();
  const [checkedRemoteId, setCheckedRemoteId] = useState<string | null>(null);

  const post = posts.find((item) => item.id === postId) || null;
  const checkedRemote = Boolean(post) || checkedRemoteId === postId;

  useEffect(() => {
    if (post || postsLoading) return;
    let active = true;
    void fetchPostById(postId).finally(() => {
      if (active) setCheckedRemoteId(postId);
    });
    return () => {
      active = false;
    };
  }, [fetchPostById, post, postId, postsLoading]);

  return (
    <section className="feed post-detail-page">
      <div className="detail-nav-row">
        <Link className="outline-button detail-back-link" href="/">
          <ArrowLeft size={14} /> Home feed
        </Link>
        <Link className="outline-button detail-back-link" href="/saved">
          Saved items
        </Link>
      </div>

      {!post && (postsLoading || !checkedRemote) ? (
        <div className="post-loading card" role="status">Loading post...</div>
      ) : post ? (
        <PostCard post={post} detailMode />
      ) : (
        <div className="empty-state card">
          <span className="empty-icon"><Search size={22} /></span>
          <b>Post not found</b>
          <p>This post may have been deleted or is no longer available.</p>
          <Link className="primary-button" href="/">Return home</Link>
        </div>
      )}
    </section>
  );
}
