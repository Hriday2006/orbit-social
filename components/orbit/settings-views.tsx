"use client";

import { Check, LifeBuoy, Plus, Search, ShieldAlert, Trash2, Upload, X } from "lucide-react";
import Link from "next/link";
import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { Avatar } from "@/components/avatar";
import { useOrbit } from "@/lib/orbit/context";
import {
  DEFAULT_AVATAR,
  demoPeople,
  formatRelativeTime,
  validateAvatarFile,
  type Person,
  type Story,
  type UserSettings
} from "@/lib/orbit/types";
import { SETTINGS_ITEMS, type SettingsSectionId } from "./settings-config";

function ToggleSwitch({
  checked,
  onChange,
  label,
  hint
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <label className="settings-toggle-row">
      <span className="settings-toggle-copy">
        <b>{label}</b>
        {hint && <small>{hint}</small>}
      </span>
      <input
        type="checkbox"
        className="settings-checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  );
}

function AudienceSelector({
  label,
  hint,
  value,
  options,
  onChange
}: {
  label: string;
  hint: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <div className="settings-field-block">
      <b>{label}</b>
      <small>{hint}</small>
      <div className="settings-radio-row">
        {options.map((opt) => (
          <button
            type="button"
            key={opt.value}
            className={`settings-pill-btn ${value === opt.value ? "selected" : ""}`}
            onClick={() => onChange(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function PeopleListManager({
  emptyMessage,
  currentItems,
  actionLabel,
  addLabel,
  onAdd,
  onRemove,
  searchPeople,
  currentUser
}: {
  emptyMessage: string;
  currentItems: Person[];
  actionLabel: string;
  addLabel: string;
  onAdd: (person: Person) => Promise<boolean>;
  onRemove: (person: Person) => Promise<boolean>;
  searchPeople: (q: string) => Promise<Person[]>;
  currentUser: Person;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Person[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (!query.trim()) {
        setResults([]);
        setSearching(false);
        return;
      }
      setSearching(true);
      void searchPeople(query)
        .then((list) => {
          if (active) setResults(list);
        })
        .finally(() => {
          if (active) setSearching(false);
        });
    }, 180);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, searchPeople]);

  const currentHandles = new Set(currentItems.map((p) => p.handle));
  const addCandidates = results.filter(
    (p) => p.handle !== currentUser.handle && !currentHandles.has(p.handle)
  );

  return (
    <div className="settings-people-manager">
      <label className="search-page-input">
        <Search size={15} />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search people by name or @username to add..."
          aria-label="Search accounts"
        />
        {query && (
          <button type="button" onClick={() => setQuery("")} aria-label="Clear search">
            <X size={14} />
          </button>
        )}
      </label>

      {query.trim() && (
        <div className="settings-list-box">
          <span className="settings-sub-heading">Search results</span>
          {searching ? (
            <p className="search-hint">Searching...</p>
          ) : addCandidates.length ? (
            addCandidates.map((person) => (
              <div className="inbox-user-item" key={person.id || person.handle}>
                <Avatar src={person.avatar} alt={person.name} />
                <span className="inbox-user-copy">
                  <b>{person.name}</b>
                  <small>@{person.handle}</small>
                </span>
                <button type="button" className="primary-button" onClick={() => void onAdd(person)}>
                  <Plus size={13} /> {addLabel}
                </button>
              </div>
            ))
          ) : (
            <p className="search-hint">No matching accounts to add.</p>
          )}
        </div>
      )}

      <div className="settings-list-box">
        <span className="settings-sub-heading">Current list ({currentItems.length})</span>
        {currentItems.length ? (
          currentItems.map((person) => (
            <div className="inbox-user-item" key={person.id || person.handle}>
              <Link className="suggestion-person-link" href={`/profile/${encodeURIComponent(person.handle)}`}>
                <Avatar src={person.avatar} alt={person.name} />
                <span className="inbox-user-copy">
                  <b>{person.name}</b>
                  <small>@{person.handle}</small>
                </span>
              </Link>
              <button type="button" className="outline-button" onClick={() => void onRemove(person)}>
                {actionLabel}
              </button>
            </div>
          ))
        ) : (
          <p className="search-hint">{emptyMessage}</p>
        )}
      </div>
    </div>
  );
}

export function SettingsSectionView({ section }: { section: SettingsSectionId }) {
  const {
    currentUser,
    supabaseConfigured,
    saveProfile,
    profileBusy,
    userSettings,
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
    searchPeopleForInbox,
    fetchArchivedStories,
    posts,
    changePassword,
    deleteAccount,
    setReportModalOpen,
    suggestedPeople,
    flash
  } = useOrbit();

  const meta = SETTINGS_ITEMS.find((item) => item.id === section) || SETTINGS_ITEMS[0];

  // Edit Profile local state
  const [name, setName] = useState(currentUser.name);
  const [handle, setHandle] = useState(currentUser.handle);
  const [bio, setBio] = useState(currentUser.bio || "");
  const [website, setWebsite] = useState(currentUser.website || "");
  const [avatarUrl, setAvatarUrl] = useState(currentUser.avatar);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);

  // Hidden word input
  const [wordDraft, setWordDraft] = useState("");
  const [wordComments, setWordComments] = useState(true);
  const [wordMessages, setWordMessages] = useState(true);

  // Mutes search
  const [muteQuery, setMuteQuery] = useState("");
  const [muteResults, setMuteResults] = useState<Person[]>([]);

  // Archive stories
  const [archivedStories, setArchivedStories] = useState<Story[]>([]);
  const [archiveLoading, setArchiveLoading] = useState(false);

  // Account password form
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [passwordBusy, setPasswordBusy] = useState(false);

  useEffect(() => {
    if (section !== "archive") return;
    let active = true;
    const load = () => {
      setArchiveLoading(true);
      void fetchArchivedStories()
        .then((items) => {
          if (active) setArchivedStories(items);
        })
        .finally(() => {
          if (active) setArchiveLoading(false);
        });
    };
    void Promise.resolve().then(load);
    return () => {
      active = false;
    };
  }, [fetchArchivedStories, section]);

  useEffect(() => {
    if (section !== "muted" || !muteQuery.trim()) return;
    let active = true;
    const timer = window.setTimeout(() => {
      void searchPeopleForInbox(muteQuery).then((list) => {
        if (active) setMuteResults(list);
      });
    }, 180);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [muteQuery, searchPeopleForInbox, section]);

  const handleAvatarChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const err = validateAvatarFile(file);
    if (err) {
      flash(err);
      return;
    }
    setAvatarFile(file);
    setAvatarUrl(URL.createObjectURL(file));
    setRemovePhoto(false);
  };

  const handleSaveEditProfile = async (event: FormEvent) => {
    event.preventDefault();
    await saveProfile({
      name,
      handle,
      bio,
      website,
      isPrivate: Boolean(currentUser.isPrivate),
      avatar: avatarUrl,
      avatarFile,
      removePhoto
    });
  };

  const handleTogglePrivate = async (nextPrivate: boolean) => {
    await saveProfile({
      name: currentUser.name,
      handle: currentUser.handle,
      bio: currentUser.bio || "",
      website: currentUser.website || "",
      isPrivate: nextPrivate,
      avatar: currentUser.avatar
    });
  };

  const handleAddWord = async (event: FormEvent) => {
    event.preventDefault();
    const ok = await addHiddenWord(wordDraft, { hideComments: wordComments, hideMessages: wordMessages });
    if (ok) setWordDraft("");
  };

  const handleChangePassword = async (event: FormEvent) => {
    event.preventDefault();
    setPasswordStatus(null);
    if (newPassword.length < 6) {
      setPasswordStatus({ ok: false, msg: "Use at least 6 characters for your new password." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatus({ ok: false, msg: "Passwords do not match." });
      return;
    }
    setPasswordBusy(true);
    try {
      const result = await changePassword(newPassword);
      if (result.ok) {
        setPasswordStatus({ ok: true, msg: "Your password has been updated." });
        setNewPassword("");
        setConfirmPassword("");
      } else {
        setPasswordStatus({ ok: false, msg: result.error || "Could not update password." });
      }
    } finally {
      setPasswordBusy(false);
    }
  };

  const fallbackPool = supabaseConfigured ? suggestedPeople : demoPeople;

  return (
    <div className="settings-section-panel">
      <header className="settings-section-header">
        <span className="eyebrow">{meta.group.toUpperCase()}</span>
        <h2>{meta.label}</h2>
        <p>{meta.description}</p>
      </header>

      {section === "edit-profile" && (
        <form className="settings-form" onSubmit={(event) => void handleSaveEditProfile(event)}>
          <div className="edit-avatar-row">
            <Avatar className="avatar profile-large-inline" src={removePhoto ? DEFAULT_AVATAR : avatarUrl} alt={name} />
            <div className="edit-avatar-buttons">
              <label className="outline-button">
                <Upload size={14} /> Change photo
                <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={handleAvatarChange} />
              </label>
              <button
                type="button"
                className="outline-button danger-account-button"
                onClick={() => {
                  setRemovePhoto(true);
                  setAvatarFile(null);
                  setAvatarUrl(DEFAULT_AVATAR);
                }}
              >
                <Trash2 size={14} /> Remove photo
              </button>
            </div>
          </div>

          <label className="settings-field">
            <span>Display name</span>
            <input required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="settings-field">
            <span>Username</span>
            <input required maxLength={30} value={handle} onChange={(e) => setHandle(e.target.value)} />
          </label>
          <label className="settings-field">
            <span>Bio</span>
            <textarea rows={3} maxLength={160} value={bio} onChange={(e) => setBio(e.target.value)} />
          </label>
          <label className="settings-field">
            <span>Website</span>
            <input type="url" maxLength={300} placeholder="https://" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </label>
          <div className="settings-form-actions">
            <button type="submit" className="primary-button" disabled={profileBusy}>
              {profileBusy ? "Saving..." : "Save profile"} <Check size={14} />
            </button>
          </div>
        </form>
      )}

      {section === "notifications" && (
        <div className="settings-stack">
          <ToggleSwitch
            label="Pause all notifications"
            hint="Temporarily mute new notification alerts across Orbit."
            checked={userSettings.pauseAllNotifications}
            onChange={(val) => void updateSettings({ pauseAllNotifications: val })}
          />
          <ToggleSwitch
            label="Likes"
            hint="When someone likes your post, reel, or comment."
            checked={userSettings.notifyLikes}
            onChange={(val) => void updateSettings({ notifyLikes: val })}
          />
          <ToggleSwitch
            label="Comments & replies"
            hint="When someone comments on your posts or replies to your comment."
            checked={userSettings.notifyComments}
            onChange={(val) => void updateSettings({ notifyComments: val })}
          />
          <ToggleSwitch
            label="New followers & requests"
            hint="When someone follows you or requests access to a private account."
            checked={userSettings.notifyFollows}
            onChange={(val) => void updateSettings({ notifyFollows: val })}
          />
          <ToggleSwitch
            label="Direct messages"
            hint="Notify when you receive new messages or shared posts."
            checked={userSettings.notifyMessages}
            onChange={(val) => void updateSettings({ notifyMessages: val })}
          />
        </div>
      )}

      {section === "privacy" && (
        <div className="settings-stack">
          <ToggleSwitch
            label="Private account"
            hint="When enabled, only approved followers can view your posts, reels, stories, and follow lists. Enforced by Supabase RLS."
            checked={Boolean(currentUser.isPrivate)}
            onChange={(val) => void handleTogglePrivate(val)}
          />
        </div>
      )}

      {section === "close-friends" && (
        <PeopleListManager
          emptyMessage="Add trusted people to share Close Friends-only stories with them."
          currentItems={closeFriends}
          addLabel="Add"
          actionLabel="Remove"
          onAdd={toggleCloseFriend}
          onRemove={toggleCloseFriend}
          searchPeople={searchPeopleForInbox}
          currentUser={currentUser}
        />
      )}

      {section === "blocked" && (
        <PeopleListManager
          emptyMessage="You haven’t blocked any accounts. Blocked users cannot view your profile, posts, stories, or message you."
          currentItems={blockedUsers}
          addLabel="Block"
          actionLabel="Unblock"
          onAdd={blockUser}
          onRemove={unblockUser}
          searchPeople={searchPeopleForInbox}
          currentUser={currentUser}
        />
      )}

      {section === "story" && (
        <div className="settings-stack">
          <AudienceSelector
            label="Default story audience"
            hint="Choose who can view new stories you share (enforced on both storage and stories table RLS)."
            value={userSettings.storyAudience}
            options={[
              { value: "everyone", label: "Everyone who can view you" },
              { value: "close_friends", label: "Close friends only" }
            ]}
            onChange={(val) => void updateSettings({ storyAudience: val as UserSettings["storyAudience"] })}
          />
          <AudienceSelector
            label="Allow story replies"
            hint="Control who can reply to your active stories via DM."
            value={userSettings.allowStoryReplies}
            options={[
              { value: "everyone", label: "Everyone" },
              { value: "followers", label: "Followers" },
              { value: "off", label: "Off" }
            ]}
            onChange={(val) => void updateSettings({ allowStoryReplies: val as UserSettings["allowStoryReplies"] })}
          />
          <ToggleSwitch
            label="Save stories to Archive"
            hint="Automatically keep your expired stories visible in your Archive."
            checked={userSettings.archiveStories}
            onChange={(val) => void updateSettings({ archiveStories: val })}
          />
        </div>
      )}

      {section === "messages" && (
        <div className="settings-stack">
          <AudienceSelector
            label="Who can message you"
            hint="Enforced server-side when anyone starts a conversation or sends messages to you."
            value={userSettings.whoCanMessage}
            options={[
              { value: "everyone", label: "Everyone" },
              { value: "followers", label: "Followers only" },
              { value: "none", label: "Nobody" }
            ]}
            onChange={(val) => void updateSettings({ whoCanMessage: val as UserSettings["whoCanMessage"] })}
          />
          <ToggleSwitch
            label="Show read receipts"
            hint="Let conversation participants see when you’ve read their messages."
            checked={userSettings.showReadReceipts}
            onChange={(val) => void updateSettings({ showReadReceipts: val })}
          />
        </div>
      )}

      {section === "comments" && (
        <div className="settings-stack">
          <AudienceSelector
            label="Who can comment on your posts and reels"
            hint="Enforced by Supabase RLS on comments inserts."
            value={userSettings.whoCanComment}
            options={[
              { value: "everyone", label: "Everyone" },
              { value: "followers", label: "Followers only" },
              { value: "none", label: "No one" }
            ]}
            onChange={(val) => void updateSettings({ whoCanComment: val as UserSettings["whoCanComment"] })}
          />
          <ToggleSwitch
            label="Filter hidden words in comments"
            hint="Automatically hide comments containing words from your Hidden words list."
            checked={userSettings.filterHiddenWords}
            onChange={(val) => void updateSettings({ filterHiddenWords: val })}
          />
        </div>
      )}

      {section === "tags-and-mentions" && (
        <div className="settings-stack">
          <AudienceSelector
            label="Who can tag you"
            hint="Choose who can tag your account in posts and reels."
            value={userSettings.whoCanTag}
            options={[
              { value: "everyone", label: "Everyone" },
              { value: "followers", label: "Followers only" },
              { value: "none", label: "No one" }
            ]}
            onChange={(val) => void updateSettings({ whoCanTag: val as UserSettings["whoCanTag"] })}
          />
          <AudienceSelector
            label="Who can @mention you"
            hint="Choose who can mention your @username."
            value={userSettings.whoCanMention}
            options={[
              { value: "everyone", label: "Everyone" },
              { value: "followers", label: "Followers only" },
              { value: "none", label: "No one" }
            ]}
            onChange={(val) => void updateSettings({ whoCanMention: val as UserSettings["whoCanMention"] })}
          />
        </div>
      )}

      {section === "restricted" && (
        <PeopleListManager
          emptyMessage="Restricted accounts don’t trigger read receipts when you view their messages."
          currentItems={restrictedUsers}
          addLabel="Restrict"
          actionLabel="Unrestrict"
          onAdd={toggleRestrictUser}
          onRemove={toggleRestrictUser}
          searchPeople={searchPeopleForInbox}
          currentUser={currentUser}
        />
      )}

      {section === "hidden-words" && (
        <div className="settings-stack">
          <ToggleSwitch
            label="Enable hidden words filter"
            hint="Applies automatically to comments across posts/reels and incoming DMs."
            checked={userSettings.filterHiddenWords}
            onChange={(val) => void updateSettings({ filterHiddenWords: val })}
          />
          <form className="hidden-word-form" onSubmit={(event) => void handleAddWord(event)}>
            <input
              value={wordDraft}
              maxLength={80}
              onChange={(event) => setWordDraft(event.target.value)}
              placeholder="Add a word or phrase to filter..."
              aria-label="Hidden word"
            />
            <button type="submit" className="primary-button" disabled={!wordDraft.trim()}>
              <Plus size={14} /> Add word
            </button>
          </form>
          <div className="settings-word-scopes">
            <label>
              <input type="checkbox" checked={wordComments} onChange={(e) => setWordComments(e.target.checked)} />
              <span>Filter in comments</span>
            </label>
            <label>
              <input type="checkbox" checked={wordMessages} onChange={(e) => setWordMessages(e.target.checked)} />
              <span>Filter in messages</span>
            </label>
          </div>
          <div className="settings-list-box">
            <span className="settings-sub-heading">Saved words ({hiddenWords.length})</span>
            {hiddenWords.length ? (
              hiddenWords.map((entry) => (
                <div className="inbox-user-item" key={entry.id}>
                  <span className="inbox-user-copy">
                    <b>{entry.word}</b>
                    <small>
                      {[entry.hideComments ? "Comments" : null, entry.hideMessages ? "Messages" : null]
                        .filter(Boolean)
                        .join(" · ") || "Paused"}
                    </small>
                  </span>
                  <button
                    type="button"
                    className="outline-button"
                    onClick={() => void toggleHiddenWordScope(entry, "hideComments")}
                  >
                    {entry.hideComments ? "Comments: On" : "Comments: Off"}
                  </button>
                  <button
                    type="button"
                    className="outline-button"
                    onClick={() => void toggleHiddenWordScope(entry, "hideMessages")}
                  >
                    {entry.hideMessages ? "DMs: On" : "DMs: Off"}
                  </button>
                  <button
                    type="button"
                    className="outline-button danger-account-button"
                    onClick={() => void removeHiddenWord(entry.id)}
                    aria-label={`Remove ${entry.word}`}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))
            ) : (
              <p className="search-hint">No hidden words configured yet.</p>
            )}
          </div>
        </div>
      )}

      {section === "muted" && (
        <div className="settings-people-manager">
          <label className="search-page-input">
            <Search size={15} />
            <input
              value={muteQuery}
              onChange={(event) => setMuteQuery(event.target.value)}
              placeholder="Search accounts to mute..."
              aria-label="Search accounts to mute"
            />
            {muteQuery && (
              <button type="button" onClick={() => setMuteQuery("")} aria-label="Clear search">
                <X size={14} />
              </button>
            )}
          </label>

          {muteQuery.trim() && (
            <div className="settings-list-box">
              <span className="settings-sub-heading">Search results</span>
              {(muteResults.length ? muteResults : fallbackPool.filter((p) => p.handle.includes(muteQuery.toLowerCase())))
                .filter((p) => p.handle !== currentUser.handle && !mutedUsers.some((m) => m.person.handle === p.handle))
                .map((person) => (
                  <div className="inbox-user-item" key={person.id || person.handle}>
                    <Avatar src={person.avatar} alt={person.name} />
                    <span className="inbox-user-copy">
                      <b>{person.name}</b>
                      <small>@{person.handle}</small>
                    </span>
                    <button type="button" className="primary-button" onClick={() => void muteUser(person)}>
                      Mute
                    </button>
                  </div>
                ))}
            </div>
          )}

          <div className="settings-list-box">
            <span className="settings-sub-heading">Muted accounts ({mutedUsers.length})</span>
            {mutedUsers.length ? (
              mutedUsers.map(({ person, mutePosts, muteStories }) => (
                <div className="inbox-user-item" key={person.id || person.handle}>
                  <Avatar src={person.avatar} alt={person.name} />
                  <span className="inbox-user-copy">
                    <b>{person.name}</b>
                    <small>@{person.handle}</small>
                  </span>
                  <button
                    type="button"
                    className="outline-button"
                    onClick={() => void muteUser(person, { mutePosts: !mutePosts, muteStories })}
                  >
                    {mutePosts ? "Posts: Muted" : "Posts: Visible"}
                  </button>
                  <button
                    type="button"
                    className="outline-button"
                    onClick={() => void muteUser(person, { mutePosts, muteStories: !muteStories })}
                  >
                    {muteStories ? "Stories: Muted" : "Stories: Visible"}
                  </button>
                  <button type="button" className="outline-button" onClick={() => void unmuteUser(person)}>
                    Unmute
                  </button>
                </div>
              ))
            ) : (
              <p className="search-hint">No muted accounts. Muted posts and stories are hidden from your feed and story bar.</p>
            )}
          </div>
        </div>
      )}

      {section === "hide-like-counts" && (
        <div className="settings-stack">
          <ToggleSwitch
            label="Hide like counts"
            hint="Hide numeric like counts on posts, reels, and comments across Orbit while keeping reactions working."
            checked={userSettings.hideLikeCounts}
            onChange={(val) => void updateSettings({ hideLikeCounts: val })}
          />
        </div>
      )}

      {section === "appearance" && (
        <div className="settings-stack">
          <AudienceSelector
            label="Theme"
            hint="Switch between Orbit Light, Orbit Dark, or follow your operating system."
            value={userSettings.appearance}
            options={[
              { value: "system", label: "System default" },
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" }
            ]}
            onChange={(val) => void updateSettings({ appearance: val as UserSettings["appearance"] })}
          />
        </div>
      )}

      {section === "language" && (
        <div className="settings-field-block">
          <b>Display language</b>
          <small>Choose your preferred Orbit language tag (applied to document locale).</small>
          <select
            className="settings-select"
            value={userSettings.language}
            onChange={(event) => void updateSettings({ language: event.target.value as UserSettings["language"] })}
          >
            <option value="en">English</option>
            <option value="es">Español</option>
            <option value="fr">Français</option>
            <option value="de">Deutsch</option>
            <option value="hi">हिन्दी</option>
            <option value="ja">日本語</option>
          </select>
        </div>
      )}

      {section === "accessibility" && (
        <div className="settings-stack">
          <ToggleSwitch
            label="Reduce motion"
            hint="Minimize UI transitions, story animations, and hover motion."
            checked={userSettings.reducedMotion}
            onChange={(val) => void updateSettings({ reducedMotion: val })}
          />
          <ToggleSwitch
            label="Higher contrast borders & text"
            hint="Strengthen border and ink contrast across cards and inputs."
            checked={userSettings.highContrast}
            onChange={(val) => void updateSettings({ highContrast: val })}
          />
          <ToggleSwitch
            label="Always prefer captions"
            hint="Show video captions and media descriptions when available."
            checked={userSettings.autoCaptions}
            onChange={(val) => void updateSettings({ autoCaptions: val })}
          />
        </div>
      )}

      {section === "archive" && (
        <div className="settings-stack">
          <span className="settings-sub-heading">Archived stories ({archivedStories.length})</span>
          {archiveLoading ? (
            <p className="search-hint">Loading archived stories...</p>
          ) : archivedStories.length ? (
            <div className="archive-grid">
              {archivedStories.map((item) => (
                <div className="archive-tile" key={item.id}>
                  {item.mediaType === "video" ? (
                    <video src={item.mediaUrl} controls playsInline preload="metadata" />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.mediaUrl} alt={item.caption || "Archived story"} />
                  )}
                  <div className="archive-meta">
                    <small>{formatRelativeTime(item.createdAt)}</small>
                    {item.caption && <span>{item.caption}</span>}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="search-hint">No stories in your archive yet. Stories you share will stay here after 24 hours.</p>
          )}

          <span className="settings-sub-heading">Your posts ({posts.filter((p) => p.person.handle === currentUser.handle).length})</span>
          <div className="settings-list-box">
            {posts
              .filter((p) => p.person.handle === currentUser.handle)
              .map((post) => (
                <Link className="search-post" key={post.id} href={`/post/${encodeURIComponent(post.id)}`}>
                  <span>
                    <b>{post.text || "Media post"}</b>
                    <small>{post.time}</small>
                  </span>
                </Link>
              ))}
          </div>
        </div>
      )}

      {section === "help" && (
        <div className="settings-stack">
          <div className="settings-help-card">
            <LifeBuoy size={18} />
            <div>
              <b>Account & privacy safety</b>
              <p>Use Privacy, Blocked, Muted, Restricted, and Hidden Words in this menu to control who interacts with your space.</p>
            </div>
          </div>
          <div className="settings-help-card">
            <ShieldAlert size={18} />
            <div>
              <b>Found a bug or abuse issue?</b>
              <p>Submit a report directly to the moderation and engineering queue.</p>
            </div>
          </div>
          <button type="button" className="primary-button" onClick={() => setReportModalOpen(true)}>
            Report a problem
          </button>
        </div>
      )}

      {section === "account" && (
        <div className="settings-stack">
          <form className="settings-form" onSubmit={(event) => void handleChangePassword(event)}>
            <span className="settings-sub-heading">Change password</span>
            <label className="settings-field">
              <span>New password</span>
              <input
                type="password"
                minLength={6}
                required
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
              />
            </label>
            <label className="settings-field">
              <span>Confirm new password</span>
              <input
                type="password"
                minLength={6}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
              />
            </label>
            {passwordStatus && (
              <p className={passwordStatus.ok ? "auth-message" : "auth-error"} role="status">
                {passwordStatus.msg}
              </p>
            )}
            <div className="settings-form-actions">
              <button type="submit" className="primary-button" disabled={passwordBusy}>
                {passwordBusy ? "Updating..." : "Update password"}
              </button>
            </div>
          </form>

          <div className="settings-danger-box">
            <div>
              <b>Delete account</b>
              <p>Permanently remove your Orbit account, profile, posts, reels, stories, and messages.</p>
            </div>
            <button type="button" className="outline-button danger-account-button" onClick={() => void deleteAccount()}>
              Delete account
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
