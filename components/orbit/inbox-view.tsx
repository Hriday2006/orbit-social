"use client";

import { AlertCircle, Clapperboard, Image as ImageIcon, MessageCircle, Plus, Search, Send, Trash2, UserPlus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { Avatar } from "@/components/avatar";
import { useOrbit } from "@/lib/orbit/context";
import type { Person } from "@/lib/orbit/types";
import { SmartInput, type GiphyItem } from "./smart-input";

export function InboxView({ activeChatId }: { activeChatId?: string }) {
  const router = useRouter();
  const {
    chats,
    chatsLoading,
    sendMessage,
    markConversationRead,
    removeChatFromInbox,
    searchPeopleForInbox,
    startConversationWithUser,
    containsHiddenWord,
    restrictedUsers,
    userSettings
  } = useOrbit();

  const [messageDraft, setMessageDraft] = useState("");
  const [messageGif, setMessageGif] = useState<GiphyItem | null>(null);
  const [sending, setSending] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [revealedHiddenIds, setRevealedHiddenIds] = useState<string[]>([]);

  // Add people to inbox modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [userQuery, setUserQuery] = useState("");
  const [candidatePeople, setCandidatePeople] = useState<Person[]>([]);
  const [searchingPeople, setSearchingPeople] = useState(false);
  const [startingUserId, setStartingUserId] = useState<string | null>(null);

  const selectedChat = activeChatId ? chats.find((chat) => chat.id === activeChatId) || null : chats[0] || null;

  const isSelectedChatRestricted = Boolean(
    selectedChat &&
      restrictedUsers.some((p) => p.handle === selectedChat.person.handle || (p.id && p.id === selectedChat.person.id))
  );

  useEffect(() => {
    if (!selectedChat?.id || isSelectedChatRestricted || !userSettings.showReadReceipts) return;
    if (selectedChat.unread) {
      void markConversationRead(selectedChat.id);
    }
  }, [isSelectedChatRestricted, markConversationRead, selectedChat?.id, selectedChat?.unread, userSettings.showReadReceipts]);

  useEffect(() => {
    if (!addModalOpen) return;
    let active = true;
    const timer = window.setTimeout(() => {
      if (!active) return;
      setSearchingPeople(true);
      void searchPeopleForInbox(userQuery)
        .then((results) => {
          if (active) setCandidatePeople(results);
        })
        .finally(() => {
          if (active) setSearchingPeople(false);
        });
    }, 150);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [addModalOpen, searchPeopleForInbox, userQuery]);

  const handleSendMessage = async (event?: FormEvent<HTMLFormElement>, directGif?: GiphyItem) => {
    event?.preventDefault();
    const gifToSend = directGif || messageGif;
    if (!selectedChat || (!messageDraft.trim() && !gifToSend) || sending) return;
    setSending(true);
    try {
      const ok = await sendMessage(selectedChat.id, messageDraft, { mediaUrl: gifToSend?.url || null });
      if (ok) {
        setMessageDraft("");
        setMessageGif(null);
      }
    } finally {
      setSending(false);
    }
  };

  const handleRemoveChat = async (chatId: string) => {
    if (removingId) return;
    setRemovingId(chatId);
    try {
      const ok = await removeChatFromInbox(chatId);
      if (ok && activeChatId === chatId) {
        router.replace("/inbox");
      }
    } finally {
      setRemovingId(null);
    }
  };

  const handleStartConversation = async (person: Person) => {
    const key = person.id || person.handle;
    setStartingUserId(key);
    try {
      const chatId = await startConversationWithUser(person);
      if (chatId) {
        setAddModalOpen(false);
        setUserQuery("");
        router.push(`/inbox/${encodeURIComponent(chatId)}`);
      }
    } finally {
      setStartingUserId(null);
    }
  };

  const hasExistingChatWith = (person: Person) =>
    chats.find(
      (chat) =>
        (person.id && chat.person.id && chat.person.id === person.id) ||
        chat.person.handle === person.handle
    );

  return (
    <>
      <section className="messages-layout card">
        <div className="chat-list">
          <div className="chat-list-heading">
            <b>Inbox</b>
            <button
              type="button"
              className="icon-button"
              onClick={() => setAddModalOpen(true)}
              aria-label="Add people to inbox"
              title="Add people to inbox"
            >
              <Plus size={18} />
            </button>
          </div>

          {chatsLoading && !chats.length ? (
            <p className="chat-list-empty">Loading conversations...</p>
          ) : null}

          {chats.map((chat) => {
            const isSelected = selectedChat?.id === chat.id;
            return (
              <div className={`chat-preview-row ${isSelected ? "selected" : ""}`} key={chat.id}>
                <Link className="chat-preview" href={`/inbox/${encodeURIComponent(chat.id)}`}>
                  <span className="chat-avatar-wrap">
                    <Avatar src={chat.person.avatar} alt={chat.person.name} />
                    <i />
                  </span>
                  <span className="chat-preview-copy">
                    <b>{chat.person.name}</b>
                    <small>{chat.preview}</small>
                  </span>
                  <span className="chat-time">
                    {chat.time}
                    {chat.unread && <i />}
                  </span>
                </Link>
                <button
                  type="button"
                  className="icon-button chat-remove-button"
                  disabled={removingId === chat.id}
                  onClick={() => void handleRemoveChat(chat.id)}
                  aria-label={`Remove ${chat.person.name} from inbox`}
                  title="Remove from inbox"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            );
          })}

          {!chatsLoading && !chats.length && (
            <p className="chat-list-empty">
              No conversations yet. Click + to add people to your inbox.
            </p>
          )}
        </div>

        {activeChatId && !chatsLoading && !selectedChat ? (
          <div className="chat-window chat-empty">
            <MessageCircle size={26} />
            <b>Conversation not found</b>
            <span>This conversation may have been removed from your inbox.</span>
            <Link className="outline-button" href="/inbox">Back to inbox</Link>
          </div>
        ) : selectedChat ? (
          <div className="chat-window">
            <div className="chat-window-heading">
              <Link className="chat-window-person" href={`/profile/${encodeURIComponent(selectedChat.person.handle)}`}>
                <Avatar src={selectedChat.person.avatar} alt={selectedChat.person.name} />
                <span>
                  <b>{selectedChat.person.name}</b>
                  <small>@{selectedChat.person.handle} · Private conversation</small>
                </span>
              </Link>
              <button
                type="button"
                className="outline-button danger-account-button chat-header-remove"
                disabled={removingId === selectedChat.id}
                onClick={() => void handleRemoveChat(selectedChat.id)}
              >
                <Trash2 size={13} />
                <span>{removingId === selectedChat.id ? "Removing..." : "Remove"}</span>
              </button>
            </div>

            <div className="messages-scroll">
              <span className="chat-date">TODAY</span>
              {selectedChat.messages.length ? (
                selectedChat.messages.map((message, index) => {
                  const isPostShare = message.messageType === "post_share";
                  const isReelShare = message.messageType === "reel_share";
                  const isGif = message.messageType === "gif";
                  const key = message.id || `${index}-${message.text}`;

                  if (isGif && message.mediaUrl) {
                    return (
                      <div key={key} className={`message-bubble message-bubble-gif ${message.from === "me" ? "mine" : ""}`}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img className="message-gif-img" src={message.mediaUrl} alt="GIF message" loading="lazy" />
                        {message.text && <p className="message-share-note">{message.text}</p>}
                      </div>
                    );
                  }

                  if (isPostShare) {
                    const postPreview = message.sharedPost;
                    return (
                      <div key={key} className={`message-bubble message-bubble-share ${message.from === "me" ? "mine" : ""}`}>
                        {postPreview ? (
                          <Link
                            className="message-share-card"
                            href={`/post/${encodeURIComponent(postPreview.id)}`}
                          >
                            <div className="message-share-header">
                              <Avatar
                                className="avatar tiny-avatar"
                                src={postPreview.authorAvatar}
                                alt={postPreview.authorName}
                              />
                              <div className="message-share-author">
                                <b>{postPreview.authorName}</b>
                                <small>@{postPreview.authorHandle} · Post</small>
                              </div>
                            </div>
                            {postPreview.mediaUrl && postPreview.mediaType === "image" && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                className="message-share-thumb"
                                src={postPreview.mediaUrl}
                                alt={`Shared post by ${postPreview.authorName}`}
                              />
                            )}
                            {postPreview.mediaUrl && postPreview.mediaType === "video" && (
                              <div className="message-share-video-tag">
                                <Clapperboard size={14} /> <span>Video attachment</span>
                              </div>
                            )}
                            {(postPreview.feeling || postPreview.text) && (
                              <p className="message-share-excerpt">
                                {postPreview.feeling ? `Feeling ${postPreview.feeling}${postPreview.text ? " — " : ""}` : ""}
                                {postPreview.text}
                              </p>
                            )}
                            {!postPreview.text && !postPreview.feeling && !postPreview.mediaUrl && (
                              <p className="message-share-excerpt">
                                <ImageIcon size={13} /> Open shared post
                              </p>
                            )}
                          </Link>
                        ) : (
                          <div className="message-share-card unavailable">
                            <AlertCircle size={15} />
                            <div>
                              <b>Post unavailable</b>
                              <small>This post was deleted or is no longer visible.</small>
                            </div>
                          </div>
                        )}
                        {message.text && <p className="message-share-note">{message.text}</p>}
                      </div>
                    );
                  }

                  if (isReelShare) {
                    const reelPreview = message.sharedReel;
                    return (
                      <div key={key} className={`message-bubble message-bubble-share ${message.from === "me" ? "mine" : ""}`}>
                        {reelPreview ? (
                          <Link
                            className="message-share-card"
                            href={`/reels/${encodeURIComponent(reelPreview.id)}`}
                          >
                            <div className="message-share-header">
                              <Avatar
                                className="avatar tiny-avatar"
                                src={reelPreview.authorAvatar}
                                alt={reelPreview.authorName}
                              />
                              <div className="message-share-author">
                                <b>{reelPreview.authorName}</b>
                                <small>@{reelPreview.authorHandle} · Reel</small>
                              </div>
                            </div>
                            {reelPreview.posterUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                className="message-share-thumb"
                                src={reelPreview.posterUrl}
                                alt={`Shared reel by ${reelPreview.authorName}`}
                              />
                            ) : (
                              <div className="message-share-video-tag">
                                <Clapperboard size={14} /> <span>Watch Reel</span>
                              </div>
                            )}
                            {reelPreview.caption && <p className="message-share-excerpt">{reelPreview.caption}</p>}
                          </Link>
                        ) : (
                          <div className="message-share-card unavailable">
                            <AlertCircle size={15} />
                            <div>
                              <b>Reel unavailable</b>
                              <small>This reel was deleted or is no longer visible.</small>
                            </div>
                          </div>
                        )}
                        {message.text && <p className="message-share-note">{message.text}</p>}
                      </div>
                    );
                  }

                  const isHiddenIncoming =
                    message.from === "them" &&
                    message.text &&
                    containsHiddenWord(message.text, "messages") &&
                    !revealedHiddenIds.includes(key);

                  if (isHiddenIncoming) {
                    return (
                      <div key={key} className="message-bubble message-bubble-filtered">
                        <span>Filtered message (hidden word)</span>
                        <button
                          type="button"
                          onClick={() => setRevealedHiddenIds((ids) => [...ids, key])}
                        >
                          Show
                        </button>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={key}
                      className={`message-bubble ${message.from === "me" ? "mine" : ""}`}
                    >
                      {message.text}
                    </div>
                  );
                })
              ) : (
                <p className="no-comments">Say hello to start this conversation.</p>
              )}
            </div>

            <form className="message-form" onSubmit={(event) => void handleSendMessage(event)}>
              <SmartInput
                value={messageDraft}
                onChange={setMessageDraft}
                placeholder="Write a message..."
                maxLength={4000}
                disabled={sending}
                selectedGif={messageGif}
                onSelectGif={(gif) => {
                  if (gif) void handleSendMessage(undefined, gif);
                  else setMessageGif(null);
                }}
                onSubmit={() => void handleSendMessage()}
              />
              <button
                className="send-button"
                aria-label="Send message"
                type="submit"
                disabled={(!messageDraft.trim() && !messageGif) || sending}
              >
                <Send size={17} />
              </button>
            </form>
          </div>
        ) : (
          <div className="chat-window chat-empty">
            <MessageCircle size={26} />
            <b>Your conversations will appear here</b>
            <span>Choose a conversation or add someone new to your inbox.</span>
            <button type="button" className="primary-button" onClick={() => setAddModalOpen(true)}>
              <UserPlus size={15} /> Add people to inbox
            </button>
          </div>
        )}
      </section>

      {addModalOpen && (
        <div className="modal-backdrop" onClick={() => setAddModalOpen(false)}>
          <div className="edit-profile-modal inbox-people-modal" onClick={(event) => event.stopPropagation()}>
            <div className="edit-profile-heading">
              <div>
                <span className="eyebrow">DIRECT MESSAGES</span>
                <h2>Add people to inbox</h2>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => setAddModalOpen(false)}
                aria-label="Close add people modal"
              >
                <X size={19} />
              </button>
            </div>

            <label className="search-page-input inbox-search-input">
              <Search size={16} />
              <input
                autoFocus
                value={userQuery}
                onChange={(event) => setUserQuery(event.target.value)}
                placeholder="Search by name or @username..."
                aria-label="Search users to message"
              />
              {userQuery && (
                <button type="button" onClick={() => setUserQuery("")} aria-label="Clear user search">
                  <X size={14} />
                </button>
              )}
            </label>

            <div className="inbox-user-results">
              {searchingPeople ? (
                <p className="search-hint">Searching people...</p>
              ) : candidatePeople.length ? (
                candidatePeople.map((person) => {
                  const existingChat = hasExistingChatWith(person);
                  const key = person.id || person.handle;
                  return (
                    <div className="inbox-user-item" key={key}>
                      <Avatar src={person.avatar} alt={person.name} />
                      <span className="inbox-user-copy">
                        <b>{person.name}</b>
                        <small>@{person.handle}</small>
                      </span>
                      <button
                        type="button"
                        className={existingChat ? "outline-button" : "primary-button"}
                        disabled={startingUserId === key}
                        onClick={() => void handleStartConversation(person)}
                      >
                        {startingUserId === key
                          ? "Opening..."
                          : existingChat
                            ? "Open chat"
                            : "Message"}
                      </button>
                    </div>
                  );
                })
              ) : (
                <p className="search-hint">No matching people found.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
