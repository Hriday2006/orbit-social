"use client";

import { Check, Clapperboard, LayoutGrid, Lock, LogOut, MessageCircle, Plus, Search, SlidersHorizontal, UserX } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/avatar";
import { useOrbit } from "@/lib/orbit/context";
import type { Person, Post, Reel } from "@/lib/orbit/types";
import { PostCard } from "./post-card";

export function ProfileView({ username }: { username: string }) {
  const router = useRouter();
  const {
    supabaseConfigured,
    currentUser,
    posts,
    reels,
    followCounts,
    setEditingProfile,
    deleteAccount,
    logOut,
    fetchProfileByUsername,
    toggleFollow,
    isFollowingUser,
    isFollowRequested,
    followLabel,
    startConversationWithUser,
    blockUser
  } = useOrbit();

  const decodedUsername = decodeURIComponent(username).replace(/^@/, "").toLowerCase();
  const isOwnProfile = decodedUsername === currentUser.handle.toLowerCase();

  const [tab, setTab] = useState<"posts" | "reels">("posts");
  const [remotePerson, setRemotePerson] = useState<Person | null>(null);
  const [remoteCounts, setRemoteCounts] = useState({ followers: 0, following: 0, posts: 0 });
  const [remotePosts, setRemotePosts] = useState<Post[]>([]);
  const [remoteReels, setRemoteReels] = useState<Reel[]>([]);
  const [loadedHandle, setLoadedHandle] = useState<string | null>(null);

  useEffect(() => {
    if (isOwnProfile) return;

    let active = true;
    void fetchProfileByUsername(decodedUsername)
      .then((res) => {
        if (!active) return;
        setRemotePerson(res.person);
        setRemoteCounts({ followers: res.followers, following: res.following, posts: res.posts });
        setRemotePosts(res.userPosts);
        setRemoteReels(res.userReels);
      })
      .finally(() => {
        if (active) setLoadedHandle(decodedUsername);
      });

    return () => {
      active = false;
    };
  }, [decodedUsername, fetchProfileByUsername, isOwnProfile]);

  const profilePerson = isOwnProfile ? currentUser : remotePerson;
  const counts = isOwnProfile ? followCounts : remoteCounts;
  const loading = !isOwnProfile && loadedHandle !== decodedUsername;

  const userPosts = isOwnProfile
    ? posts.filter((post) => post.person.handle.toLowerCase() === decodedUsername)
    : remotePosts;
  const userReels = isOwnProfile
    ? reels.filter((reel) => reel.person.handle.toLowerCase() === decodedUsername)
    : remoteReels;

  const canViewPrivateContent =
    isOwnProfile || !profilePerson?.isPrivate || isFollowingUser(profilePerson.handle);

  const handleMessageUser = async () => {
    if (!profilePerson) return;
    const chatId = await startConversationWithUser(profilePerson);
    if (chatId) router.push(`/inbox/${encodeURIComponent(chatId)}`);
  };

  if (loading) {
    return <div className="post-loading card" role="status">Loading profile...</div>;
  }

  if (!profilePerson) {
    return (
      <div className="empty-state card profile-not-found">
        <span className="empty-icon"><Search size={22} /></span>
        <b>Profile not found</b>
        <p>We couldn’t find an Orbit account for @{decodedUsername}.</p>
        <Link className="primary-button" href="/search">Search Orbit</Link>
      </div>
    );
  }

  return (
    <>
      <section className="profile-hero card">
        <div className="profile-cover"><span>✳</span></div>
        <div className="profile-details">
          <Avatar className="avatar profile-large" src={profilePerson.avatar} alt={profilePerson.name} />
          <div className="profile-buttons">
            {isOwnProfile ? (
              <>
                <button type="button" className="outline-button" onClick={() => setEditingProfile(true)}>
                  Edit profile
                </button>
                <Link className="outline-button" href="/settings">
                  <SlidersHorizontal size={14} /> Settings
                </Link>
                {supabaseConfigured && (
                  <button type="button" className="outline-button danger-account-button" onClick={() => void deleteAccount()}>
                    Delete account
                  </button>
                )}
                <button type="button" className="outline-button logout-button" onClick={() => void logOut()}>
                  <LogOut size={14} /> Log out
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className={isFollowingUser(profilePerson.handle) || isFollowRequested(profilePerson.handle) ? "outline-button" : "primary-button"}
                  onClick={() => void toggleFollow(profilePerson.handle, profilePerson)}
                >
                  {isFollowingUser(profilePerson.handle) || isFollowRequested(profilePerson.handle) ? <Check size={14} /> : <Plus size={14} />}
                  {followLabel(profilePerson.handle)}
                </button>
                <button type="button" className="outline-button" onClick={() => void handleMessageUser()}>
                  <MessageCircle size={14} /> Message
                </button>
                <button
                  type="button"
                  className="outline-button danger-account-button"
                  onClick={() => {
                    if (window.confirm(`Block @${profilePerson.handle}? They won’t be able to view your profile or message you.`)) {
                      void blockUser(profilePerson).then((ok) => {
                        if (ok) router.push("/");
                      });
                    }
                  }}
                >
                  <UserX size={14} /> Block
                </button>
              </>
            )}
          </div>
          <h2>{profilePerson.name}</h2>
          <p>@{profilePerson.handle}</p>
          <p className="profile-bio">{profilePerson.bio}</p>
          {profilePerson.website && (
            <a className="profile-website" href={profilePerson.website} target="_blank" rel="noopener noreferrer">
              {profilePerson.website.replace(/^https?:\/\//, "")}
            </a>
          )}
          <div className="profile-stats">
            <span><b>{userPosts.length || counts.posts}</b> posts</span>
            <span><b>{counts.followers}</b> followers</span>
            <span><b>{counts.following}</b> following</span>
          </div>
        </div>
      </section>

      <div className="profile-tabs">
        <button type="button" className={tab === "posts" ? "selected" : ""} onClick={() => setTab("posts")}>
          <LayoutGrid size={14} /> Posts ({userPosts.length})
        </button>
        <button type="button" className={tab === "reels" ? "selected" : ""} onClick={() => setTab("reels")}>
          <Clapperboard size={14} /> Reels ({userReels.length})
        </button>
      </div>

      <section className="feed">
        {!canViewPrivateContent ? (
          <div className="empty-state card">
            <span className="empty-icon"><Lock size={22} /></span>
            <b>This account is private</b>
            <p>Follow @{profilePerson.handle} to see their posts and reels once approved.</p>
          </div>
        ) : tab === "posts" ? (
          userPosts.length ? (
            userPosts.map((post) => <PostCard key={post.id} post={post} />)
          ) : (
            <div className="empty-state card">
              <span className="empty-icon"><Search size={22} /></span>
              <b>{isOwnProfile ? "Your story starts here" : "No posts yet"}</b>
              <p>{isOwnProfile ? "Share a little moment and it will show up here." : `@${profilePerson.handle} hasn’t shared any posts yet.`}</p>
            </div>
          )
        ) : userReels.length ? (
          <div className="search-reel-grid">
            {userReels.map((reel) => (
              <Link className="search-reel" key={reel.id} href={`/reels/${encodeURIComponent(reel.id)}`}>
                <span className="search-reel-caption">{reel.caption || "Watch reel"}</span>
                <small>@{reel.person.handle}</small>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-state card">
            <span className="empty-icon"><Clapperboard size={22} /></span>
            <b>No reels yet</b>
            <p>{isOwnProfile ? "Share a short video on the Reels page." : `@${profilePerson.handle} hasn’t shared any reels yet.`}</p>
          </div>
        )}
      </section>
    </>
  );
}
