"use client";

import { ArrowRight, Check, Plus, Search, Video, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Avatar } from "@/components/avatar";
import { useOrbit } from "@/lib/orbit/context";
import { mapProfile, type Person, type ProfileRow, type SearchType } from "@/lib/orbit/types";
import { createClient as createSupabaseClient } from "@/lib/supabase/client";

const VALID_TYPES: SearchType[] = ["All", "Reels", "People", "Accounts", "Posts", "Hashtags"];

export function SearchView() {
  const searchParams = useSearchParams();
  const {
    supabaseConfigured,
    currentUser,
    suggestedPeople,
    reels,
    posts,
    recentSearches,
    search,
    setSearch,
    searchType,
    setSearchType,
    saveRecentSearch,
    clearRecentSearches,
    toggleFollow,
    isFollowingUser,
    isFollowRequested,
    followLabel
  } = useOrbit();

  const [remotePeople, setRemotePeople] = useState<Person[] | null>(null);

  useEffect(() => {
    const q = searchParams.get("q");
    const t = searchParams.get("type") as SearchType | null;
    if (q !== null) setSearch(q);
    if (t && VALID_TYPES.includes(t)) setSearchType(t);
  }, [searchParams, setSearch, setSearchType]);

  useEffect(() => {
    const query = search.trim().replace(/^[@#]/, "").replace(/[%_*]/g, "");
    if (query.length < 2 || !supabaseConfigured || searchType === "Hashtags") return;
    const supabase = createSupabaseClient(true);
    if (!supabase) return;

    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const [usernameResult, nameResult] = await Promise.all([
          supabase.from("profiles").select("id, username, display_name, bio, avatar_url, website, is_private").ilike("username", `${query}%`).limit(12),
          supabase.from("profiles").select("id, username, display_name, bio, avatar_url, website, is_private").ilike("display_name", `%${query}%`).limit(12)
        ]);
        if (usernameResult.error || nameResult.error || !active) return;
        const peopleById = new Map<string, Person>();
        [...(usernameResult.data || []), ...(nameResult.data || [])].forEach((row) => {
          const mapped = mapProfile(row as ProfileRow);
          if (mapped.id) peopleById.set(mapped.id, mapped);
        });
        setRemotePeople(Array.from(peopleById.values()));
      } catch (error) {
        console.error("Could not search accounts.", error);
      }
    }, 300);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [search, searchType, supabaseConfigured]);

  const activePeoplePool = search.trim().replace(/^[@#]/, "").length >= 2 && remotePeople !== null ? remotePeople : suggestedPeople;

  const searchResults = useMemo(() => {
    const query = search.trim().toLowerCase().replace(/^[@#]/, "");
    const everyoneMap = new Map<string, Person>();
    [currentUser, ...activePeoplePool].forEach((person) => everyoneMap.set(person.handle, person));
    const everyone = Array.from(everyoneMap.values());
    const hashtags = Array.from(
      new Set([...reels.flatMap((reel) => reel.hashtags || []), ...posts.flatMap((post) => post.hashtags || [])])
    );

    return {
      people: everyone.filter((person) => !query || person.name.toLowerCase().includes(query)),
      accounts: everyone.filter((person) => !query || person.handle.toLowerCase().includes(query)),
      reels: reels.filter(
        (reel) =>
          !query ||
          `${reel.caption} ${reel.person.name} ${reel.person.handle} ${(reel.hashtags || []).join(" ")}`.toLowerCase().includes(query)
      ),
      posts: posts.filter(
        (post) =>
          !query ||
          `${post.text} ${post.person.name} ${post.person.handle} ${(post.hashtags || []).join(" ")}`.toLowerCase().includes(query)
      ),
      hashtags: hashtags.filter((tag) => !query || tag.includes(query))
    };
  }, [activePeoplePool, currentUser, posts, reels, search]);

  const hasSearchMatches =
    searchType === "People"
      ? searchResults.people.length > 0
      : searchType === "Accounts"
        ? searchResults.accounts.length > 0
        : searchType === "Reels"
          ? searchResults.reels.length > 0
          : searchType === "Posts"
            ? searchResults.posts.length > 0
            : searchType === "Hashtags"
              ? searchResults.hashtags.length > 0
              : searchResults.people.length +
                  searchResults.accounts.length +
                  searchResults.reels.length +
                  searchResults.posts.length +
                  searchResults.hashtags.length >
                0;

  const displayedPeople =
    searchType === "Accounts"
      ? searchResults.accounts
      : searchType === "People"
        ? searchResults.people
        : [
            ...searchResults.people,
            ...searchResults.accounts.filter((account) => !searchResults.people.some((person) => person.handle === account.handle))
          ];

  return (
    <section className="search-page">
      <div className="search-page-heading">
        <div>
          <span className="eyebrow">EXPLORE ORBIT</span>
          <h2>Find your next favorite.</h2>
          <p>Search people, accounts, reels, and posts.</p>
        </div>
        <Search size={22} />
      </div>

      <label className="search-page-input">
        <Search size={17} />
        <input
          autoFocus
          value={search}
          onKeyDown={(event) => {
            if (event.key === "Enter") void saveRecentSearch(search);
          }}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search people, accounts, reels, posts..."
          aria-label="Search people, accounts, reels, and posts"
        />
        {search && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setRemotePeople(null);
            }}
            aria-label="Clear search"
          >
            <X size={15} />
          </button>
        )}
      </label>

      <div className="search-tabs" role="tablist" aria-label="Search result type">
        {VALID_TYPES.map((type) => (
          <button
            type="button"
            key={type}
            role="tab"
            aria-selected={searchType === type}
            className={searchType === type ? "selected" : ""}
            onClick={() => setSearchType(type)}
          >
            {type}
          </button>
        ))}
      </div>

      {!search.trim() && <p className="search-hint">Try a name, @username, or topic like “weekend”.</p>}

      {!search.trim() && recentSearches.length > 0 && (
        <section className="recent-searches">
          <div className="search-results-title">
            <b>Recent searches</b>
            <button type="button" onClick={() => void clearRecentSearches()}>Clear</button>
          </div>
          <div className="search-hashtags">
            {recentSearches.map((query) => (
              <button
                type="button"
                key={query}
                onClick={() => {
                  setSearch(query);
                  setSearchType(query.startsWith("#") ? "Hashtags" : "All");
                }}
              >
                {query}
              </button>
            ))}
          </div>
        </section>
      )}

      {(searchType === "All" || searchType === "People" || searchType === "Accounts") && (
        <section className="search-results-section">
          <div className="search-results-title">
            <b>{searchType === "Accounts" ? "Accounts" : searchType === "People" ? "People" : "People & accounts"}</b>
            <span>{displayedPeople.length}</span>
          </div>
          {displayedPeople.map((person) => (
            <div className="search-person" key={person.handle}>
              <Link className="search-person-link" href={`/profile/${encodeURIComponent(person.handle)}`}>
                <Avatar src={person.avatar} alt={person.name} />
                <span>
                  <b>{person.name}</b>
                  <small>@{person.handle}</small>
                  {person.bio && <small className="search-bio">{person.bio}</small>}
                </span>
              </Link>
              {person.id !== currentUser.id && (
                <button
                  type="button"
                  className={`follow-button ${isFollowingUser(person.handle) ? "following" : isFollowRequested(person.handle) ? "requested" : ""}`}
                  onClick={() => void toggleFollow(person.handle, person)}
                >
                  {isFollowingUser(person.handle) || isFollowRequested(person.handle) ? <Check size={15} /> : <Plus size={15} />}
                  <span>{followLabel(person.handle)}</span>
                </button>
              )}
            </div>
          ))}
        </section>
      )}

      {(searchType === "All" || searchType === "Reels" || searchType === "Hashtags") && (
        <section className="search-results-section">
          <div className="search-results-title">
            <b>Reels</b>
            <span>{searchResults.reels.length}</span>
          </div>
          <div className="search-reel-grid">
            {searchResults.reels.map((reel) => (
              <Link className="search-reel" key={reel.id} href={`/reels/${encodeURIComponent(reel.id)}`}>
                <Image src={reel.poster || reel.person.avatar} alt="" width={300} height={390} unoptimized />
                <span className="search-reel-play"><Video size={15} /></span>
                <span className="search-reel-caption">{reel.caption}</span>
                <small>@{reel.person.handle}</small>
              </Link>
            ))}
          </div>
        </section>
      )}

      {(searchType === "All" || searchType === "Posts" || searchType === "Hashtags") && (
        <section className="search-results-section">
          <div className="search-results-title">
            <b>Posts</b>
            <span>{searchResults.posts.length}</span>
          </div>
          {searchResults.posts.map((post) => (
            <Link className="search-post" key={post.id} href={`/post/${encodeURIComponent(post.id)}`}>
              <Avatar src={post.person.avatar} alt={post.person.name} />
              <span>
                <b>{post.person.name}</b>
                <small>{post.text}</small>
              </span>
              <ArrowRight size={16} />
            </Link>
          ))}
        </section>
      )}

      {(searchType === "All" || searchType === "Hashtags") && searchResults.hashtags.length > 0 && (
        <section className="search-results-section">
          <div className="search-results-title">
            <b>Hashtags</b>
            <span>{searchResults.hashtags.length}</span>
          </div>
          <div className="search-hashtags">
            {searchResults.hashtags.map((tag) => (
              <button
                type="button"
                key={tag}
                onClick={() => {
                  setSearch(`#${tag}`);
                  setSearchType("Hashtags");
                }}
              >
                {`#${tag}`}
              </button>
            ))}
          </div>
        </section>
      )}

      {search.trim() && !hasSearchMatches && (
        <div className="empty-state card">
          <span className="empty-icon"><Search size={22} /></span>
          <b>No matches yet</b>
          <p>Try a different name, account, hashtag, or keyword.</p>
        </div>
      )}
    </section>
  );
}
