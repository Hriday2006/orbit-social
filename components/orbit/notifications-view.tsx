"use client";

import { Bell, Heart, MessageCircle, Sparkles, Users } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { useOrbit } from "@/lib/orbit/context";
import { demoPeople } from "@/lib/orbit/types";

export function NotificationsView() {
  const {
    supabaseConfigured,
    notifications,
    incomingFollowRequests,
    markNotificationsRead,
    respondToFollowRequest
  } = useOrbit();

  const demoItems = [
    { id: "dn-1", person: demoPeople[0], text: "liked your photo.", time: "12 min ago", kind: "like", readAt: null },
    { id: "dn-2", person: demoPeople[2], text: "and 3 others started following you.", time: "1 hr ago", kind: "follow", readAt: null },
    { id: "dn-3", person: demoPeople[3], text: "mentioned you in a comment: “this is so you!”", time: "3 hr ago", kind: "comment", readAt: null },
    { id: "dn-4", person: demoPeople[1], text: "shared a new story.", time: "5 hr ago", kind: "story", readAt: "read" }
  ];

  const items = supabaseConfigured ? notifications : demoItems;

  return (
    <section className="notification-list card">
      <div className="notification-heading">
        <b>Activity</b>
        <button type="button" onClick={() => void markNotificationsRead()}>Mark all as read</button>
      </div>

      {supabaseConfigured && incomingFollowRequests.length > 0 && (
        <section className="follow-requests">
          <b>Follow requests</b>
          {incomingFollowRequests.map((person) => (
            <div className="follow-request" key={person.id || person.handle}>
              <Link className="follow-request-link" href={`/profile/${encodeURIComponent(person.handle)}`}>
                <Avatar src={person.avatar} alt={person.name} />
                <span>
                  <b>{person.name}</b>
                  <small>@{person.handle}</small>
                </span>
              </Link>
              <button type="button" onClick={() => void respondToFollowRequest(person, "accepted")}>Accept</button>
              <button type="button" className="decline-request" onClick={() => void respondToFollowRequest(person, "rejected")}>
                Decline
              </button>
            </div>
          ))}
        </section>
      )}

      {items.map((item) => (
        <div className={`notification-item ${item.readAt ? "" : "unread"}`} key={item.id}>
          <Link href={`/profile/${encodeURIComponent(item.person.handle)}`}>
            <Avatar src={item.person.avatar} alt={item.person.name} />
          </Link>
          <span>
            <Link href={`/profile/${encodeURIComponent(item.person.handle)}`}>
              <b>{item.person.name}</b>
            </Link>{" "}
            {item.text}
            <small>{item.time}</small>
          </span>
          <span className={`notification-kind ${item.kind}`}>
            {item.kind.includes("like") ? (
              <Heart size={13} fill="currentColor" />
            ) : item.kind === "follow" ? (
              <Users size={13} />
            ) : item.kind === "story" ? (
              <Sparkles size={13} />
            ) : (
              <MessageCircle size={13} />
            )}
          </span>
        </div>
      ))}

      {supabaseConfigured && !notifications.length && !incomingFollowRequests.length && (
        <div className="empty-state">
          <span className="empty-icon"><Bell size={21} /></span>
          <b>You’re all caught up</b>
          <p>Likes, comments, and new followers will appear here.</p>
        </div>
      )}
    </section>
  );
}
