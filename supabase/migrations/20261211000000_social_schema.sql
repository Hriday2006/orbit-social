create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9._]{3,30}$'),
  display_name text not null check (char_length(display_name) between 1 and 60),
  bio text not null default '' check (char_length(bio) <= 160),
  website text check (website is null or char_length(website) <= 2048),
  avatar_url text,
  is_private boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  following_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  media_path text,
  hashtags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.post_likes (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table public.saved_posts (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table public.reels (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  caption text not null default '' check (char_length(caption) <= 2200),
  video_path text not null,
  thumbnail_path text,
  hashtags text[] not null default '{}',
  unlock_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (video_path like user_id::text || '/%'),
  check (thumbnail_path is null or thumbnail_path like user_id::text || '/%')
);

create table public.reel_likes (
  reel_id uuid not null references public.reels (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (reel_id, user_id)
);

create table public.saved_reels (
  reel_id uuid not null references public.reels (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (reel_id, user_id)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  post_id uuid references public.posts (id) on delete cascade,
  reel_id uuid references public.reels (id) on delete cascade,
  parent_id uuid references public.comments (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (num_nonnulls(post_id, reel_id) = 1)
);

create table public.comment_likes (
  comment_id uuid not null references public.comments (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  kind text not null check (kind in ('follow', 'like_reel', 'comment_reel', 'reply_comment', 'like_comment', 'like_post', 'comment_post')),
  reel_id uuid references public.reels (id) on delete cascade,
  post_id uuid references public.posts (id) on delete cascade,
  comment_id uuid references public.comments (id) on delete cascade,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.conversation_members (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create table public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reported_user_id uuid references public.profiles (id) on delete set null,
  reel_id uuid references public.reels (id) on delete set null,
  comment_id uuid references public.comments (id) on delete set null,
  reason text not null check (char_length(reason) between 3 and 1000),
  created_at timestamptz not null default now(),
  check (num_nonnulls(reported_user_id, reel_id, comment_id) = 1)
);

create table public.recent_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  query text not null check (char_length(query) between 1 and 120),
  created_at timestamptz not null default now()
);

create index profiles_username_search_idx on public.profiles using gin (to_tsvector('simple', username || ' ' || display_name));
create index follows_following_status_idx on public.follows (following_id, status);
create index posts_feed_idx on public.posts (created_at desc);
create index posts_hashtags_idx on public.posts using gin (hashtags);
create index post_likes_post_idx on public.post_likes (post_id);
create index reels_feed_idx on public.reels (created_at desc);
create index reels_hashtags_idx on public.reels using gin (hashtags);
create index comments_reel_created_idx on public.comments (reel_id, created_at);
create index messages_conversation_created_idx on public.messages (conversation_id, created_at);
create index notifications_user_created_idx on public.notifications (user_id, created_at desc);
create index recent_searches_user_created_idx on public.recent_searches (user_id, created_at desc);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
create trigger posts_set_updated_at before update on public.posts
for each row execute function public.set_updated_at();
create trigger reels_set_updated_at before update on public.reels
for each row execute function public.set_updated_at();
create trigger comments_set_updated_at before update on public.comments
for each row execute function public.set_updated_at();

create function public.ensure_comment_parent_matches_content()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  parent_post_id uuid;
  parent_reel_id uuid;
begin
  if new.parent_id is null then
    return new;
  end if;
  select c.post_id, c.reel_id into parent_post_id, parent_reel_id
  from public.comments c where c.id = new.parent_id;
  if not found then
    raise exception 'Parent comment was not found.';
  end if;
  if parent_post_id is distinct from new.post_id or parent_reel_id is distinct from new.reel_id then
    raise exception 'A reply must belong to the same post or reel as its parent.';
  end if;
  return new;
end;
$$;

create trigger comments_parent_matches_content before insert on public.comments
for each row execute function public.ensure_comment_parent_matches_content();

create function public.can_view_user(target_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = target_user
      and (
        p.id = (select auth.uid())
        or not p.is_private
        or exists (
          select 1 from public.follows f
          where f.follower_id = (select auth.uid())
            and f.following_id = p.id
            and f.status = 'accepted'
        )
      )
      and not exists (
        select 1 from public.user_blocks b
        where (b.blocker_id = (select auth.uid()) and b.blocked_id = p.id)
           or (b.blocker_id = p.id and b.blocked_id = (select auth.uid()))
      )
  );
$$;

create function public.can_view_reel(target_reel uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.reels r
    where r.id = target_reel
      and public.can_view_user(r.user_id)
      and (r.user_id = (select auth.uid()) or r.unlock_at is null or r.unlock_at <= now())
  );
$$;

create function public.can_discover_user(target_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = target_user
      and (
        p.id = (select auth.uid())
        or not exists (
          select 1 from public.user_blocks b
          where (b.blocker_id = (select auth.uid()) and b.blocked_id = p.id)
             or (b.blocker_id = p.id and b.blocked_id = (select auth.uid()))
        )
      )
  );
$$;

create function public.set_follow_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (select 1 from public.profiles p where p.id = new.following_id and p.is_private) then
    new.status := 'pending';
  else
    new.status := 'accepted';
  end if;
  return new;
end;
$$;

create trigger set_follow_status_before_insert before insert on public.follows
for each row execute function public.set_follow_status();

create function public.is_conversation_member(target_conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.conversation_members m
    where m.conversation_id = target_conversation
      and m.user_id = (select auth.uid())
  ) and not exists (
    select 1
    from public.conversation_members own_member
    join public.conversation_members other_member
      on other_member.conversation_id = own_member.conversation_id
     and other_member.user_id <> own_member.user_id
    join public.user_blocks b
      on (b.blocker_id = own_member.user_id and b.blocked_id = other_member.user_id)
      or (b.blocker_id = other_member.user_id and b.blocked_id = own_member.user_id)
    where own_member.conversation_id = target_conversation
      and own_member.user_id = (select auth.uid())
  );
$$;

create function public.remove_follows_on_block()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.follows
  where (follower_id = new.blocker_id and following_id = new.blocked_id)
     or (follower_id = new.blocked_id and following_id = new.blocker_id);
  return new;
end;
$$;

create trigger remove_follows_after_block after insert on public.user_blocks
for each row execute function public.remove_follows_on_block();

create function public.create_conversation_with(target_user uuid)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  conversation uuid;
begin
  if auth.uid() is null or target_user = auth.uid() then
    raise exception 'A valid conversation participant is required.';
  end if;
  if not public.can_view_user(target_user) then
    raise exception 'This account is not available for messaging.';
  end if;

  insert into public.conversations (created_by) values (auth.uid()) returning id into conversation;
  insert into public.conversation_members (conversation_id, user_id)
  values (conversation, auth.uid()), (conversation, target_user);
  return conversation;
end;
$$;

create function public.mark_conversation_read(target_conversation uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_conversation_member(target_conversation) then
    raise exception 'You are not a member of this conversation.';
  end if;
  update public.messages
  set read_at = now()
  where conversation_id = target_conversation
    and sender_id <> (select auth.uid())
    and read_at is null;
end;
$$;

create function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  requested_username text;
  username_value text;
begin
  requested_username := lower(regexp_replace(coalesce(new.raw_user_meta_data ->> 'username', ''), '[^a-z0-9._]', '', 'g'));
  if char_length(requested_username) < 3 then
    requested_username := 'member' || substr(replace(new.id::text, '-', ''), 1, 10);
  end if;
  username_value := left(requested_username, 21);
  if exists (select 1 from public.profiles p where p.username = username_value) then
    username_value := left(username_value, 20) || substr(replace(new.id::text, '-', ''), 1, 8);
  end if;

  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    username_value,
    left(coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), split_part(coalesce(new.email, 'Orbit member'), '@', 1)), 60)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to delete your account.';
  end if;
  delete from auth.users where id = (select auth.uid());
end;
$$;

create trigger create_profile_after_signup
after insert on auth.users
for each row execute function public.create_profile_for_new_user();

create function public.notify_reel_like()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  owner_id uuid;
begin
  select user_id into owner_id from public.reels where id = new.reel_id;
  if owner_id is not null and owner_id <> new.user_id then
    insert into public.notifications (user_id, actor_id, kind, reel_id)
    values (owner_id, new.user_id, 'like_reel', new.reel_id);
  end if;
  return new;
end;
$$;

create function public.notify_comment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  owner_id uuid;
begin
  if new.reel_id is not null then
    select user_id into owner_id from public.reels where id = new.reel_id;
  else
    select user_id into owner_id from public.posts where id = new.post_id;
  end if;
  if owner_id is not null and owner_id <> new.user_id then
    insert into public.notifications (user_id, actor_id, kind, reel_id, post_id, comment_id)
    values (owner_id, new.user_id, case when new.reel_id is null then 'comment_post' else 'comment_reel' end, new.reel_id, new.post_id, new.id);
  end if;
  if new.parent_id is not null then
    insert into public.notifications (user_id, actor_id, kind, reel_id, post_id, comment_id)
    select parent.user_id, new.user_id, 'reply_comment', new.reel_id, new.post_id, new.id
    from public.comments parent
    where parent.id = new.parent_id and parent.user_id <> new.user_id;
  end if;
  return new;
end;
$$;

create function public.notify_post_like()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  owner_id uuid;
begin
  select user_id into owner_id from public.posts where id = new.post_id;
  if owner_id is not null and owner_id <> new.user_id then
    insert into public.notifications (user_id, actor_id, kind, post_id)
    values (owner_id, new.user_id, 'like_post', new.post_id);
  end if;
  return new;
end;
$$;

create function public.notify_comment_like()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  owner_id uuid;
begin
  select user_id into owner_id from public.comments where id = new.comment_id;
  if owner_id is not null and owner_id <> new.user_id then
    insert into public.notifications (user_id, actor_id, kind, reel_id, post_id, comment_id)
    select owner_id, new.user_id, 'like_comment', c.reel_id, c.post_id, c.id
    from public.comments c where c.id = new.comment_id;
  end if;
  return new;
end;
$$;

create function public.notify_follow()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  should_notify boolean;
begin
  if new.status = 'rejected' then
    delete from public.follows
    where follower_id = new.follower_id and following_id = new.following_id;
    return new;
  end if;
  should_notify := tg_op = 'INSERT';
  if tg_op = 'UPDATE' then
    should_notify := old.status is distinct from new.status;
  end if;
  if new.status = 'accepted' and should_notify then
    insert into public.notifications (user_id, actor_id, kind)
    values (new.following_id, new.follower_id, 'follow');
  end if;
  return new;
end;
$$;

create trigger notify_on_reel_like after insert on public.reel_likes
for each row execute function public.notify_reel_like();
create trigger notify_on_post_like after insert on public.post_likes
for each row execute function public.notify_post_like();
create trigger notify_on_comment after insert on public.comments
for each row execute function public.notify_comment();
create trigger notify_on_comment_like after insert on public.comment_likes
for each row execute function public.notify_comment_like();
create trigger notify_on_follow after insert or update of status on public.follows
for each row execute function public.notify_follow();

alter table public.profiles enable row level security;
alter table public.user_blocks enable row level security;
alter table public.follows enable row level security;
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.saved_posts enable row level security;
alter table public.reels enable row level security;
alter table public.reel_likes enable row level security;
alter table public.saved_reels enable row level security;
alter table public.comments enable row level security;
alter table public.comment_likes enable row level security;
alter table public.notifications enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.content_reports enable row level security;
alter table public.recent_searches enable row level security;

create policy "Profiles are visible according to account privacy" on public.profiles
for select to authenticated using (public.can_discover_user(id));
create policy "Users create their own profile" on public.profiles
for insert to authenticated with check (id = (select auth.uid()));
create policy "Users update only their own profile" on public.profiles
for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Users see relevant follows" on public.follows
for select to authenticated using (follower_id = (select auth.uid()) or following_id = (select auth.uid()));
create policy "Users follow as themselves" on public.follows
for insert to authenticated with check (
  follower_id = (select auth.uid())
  and follower_id <> following_id
  and not exists (
    select 1 from public.user_blocks b
    where (b.blocker_id = follower_id and b.blocked_id = following_id)
       or (b.blocker_id = following_id and b.blocked_id = follower_id)
  )
);
create policy "Account owners approve or reject follows" on public.follows
for update to authenticated using (following_id = (select auth.uid()))
with check (following_id = (select auth.uid()) and status in ('accepted', 'rejected'));
create policy "Users remove their own follows" on public.follows
for delete to authenticated using (follower_id = (select auth.uid()));

create policy "Users manage their own blocks" on public.user_blocks
for all to authenticated using (blocker_id = (select auth.uid()))
with check (blocker_id = (select auth.uid()) and blocker_id <> blocked_id);

create policy "Posts are visible to permitted viewers" on public.posts
for select to authenticated using (public.can_view_user(user_id));
create policy "Users create their own posts" on public.posts
for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users edit their own posts" on public.posts
for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users delete their own posts" on public.posts
for delete to authenticated using (user_id = (select auth.uid()));

create policy "Post likes are visible to permitted viewers" on public.post_likes
for select to authenticated using (exists (select 1 from public.posts p where p.id = post_id and public.can_view_user(p.user_id)));
create policy "Users like posts as themselves" on public.post_likes
for insert to authenticated with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.posts p where p.id = post_id and public.can_view_user(p.user_id))
);
create policy "Users remove their own post likes" on public.post_likes
for delete to authenticated using (user_id = (select auth.uid()));

create policy "Users view only their saved posts" on public.saved_posts
for select to authenticated using (user_id = (select auth.uid()));
create policy "Users save permitted posts" on public.saved_posts
for insert to authenticated with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.posts p where p.id = post_id and public.can_view_user(p.user_id))
);
create policy "Users remove their own saved posts" on public.saved_posts
for delete to authenticated using (user_id = (select auth.uid()));

create policy "Reels respect privacy and time capsules" on public.reels
for select to authenticated using (
  (user_id = (select auth.uid()) or (public.can_view_user(user_id) and (unlock_at is null or unlock_at <= now())))
);
create policy "Users create their own reels" on public.reels
for insert to authenticated with check (
  user_id = (select auth.uid())
  and video_path like (select auth.uid())::text || '/%'
  and (thumbnail_path is null or thumbnail_path like (select auth.uid())::text || '/%')
);
create policy "Users edit their own reels" on public.reels
for update to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()) and video_path like (select auth.uid())::text || '/%');
create policy "Users delete their own reels" on public.reels
for delete to authenticated using (user_id = (select auth.uid()));

create policy "Reel likes are visible to permitted viewers" on public.reel_likes
for select to authenticated using (public.can_view_reel(reel_id));
create policy "Users like reels as themselves" on public.reel_likes
for insert to authenticated with check (
  user_id = (select auth.uid())
  and public.can_view_reel(reel_id)
);
create policy "Users remove their own reel likes" on public.reel_likes
for delete to authenticated using (user_id = (select auth.uid()));

create policy "Users view only their saved reels" on public.saved_reels
for select to authenticated using (user_id = (select auth.uid()));
create policy "Users save permitted reels" on public.saved_reels
for insert to authenticated with check (
  user_id = (select auth.uid())
  and public.can_view_reel(reel_id)
);
create policy "Users remove their own saved reels" on public.saved_reels
for delete to authenticated using (user_id = (select auth.uid()));

create policy "Comments are visible with their content" on public.comments
for select to authenticated using (
  (post_id is not null and exists (select 1 from public.posts p where p.id = post_id and public.can_view_user(p.user_id)))
  or (reel_id is not null and public.can_view_reel(reel_id))
);
create policy "Users comment as themselves" on public.comments
for insert to authenticated with check (
  user_id = (select auth.uid())
  and (
    (post_id is not null and exists (select 1 from public.posts p where p.id = post_id and public.can_view_user(p.user_id)))
    or (reel_id is not null and public.can_view_reel(reel_id))
  )
);
create policy "Users edit their own comments" on public.comments
for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users delete their own comments" on public.comments
for delete to authenticated using (user_id = (select auth.uid()));

create policy "Comment likes are visible to permitted viewers" on public.comment_likes
for select to authenticated using (exists (select 1 from public.comments c where c.id = comment_id));
create policy "Users like comments as themselves" on public.comment_likes
for insert to authenticated with check (user_id = (select auth.uid()) and exists (select 1 from public.comments c where c.id = comment_id));
create policy "Users remove their own comment likes" on public.comment_likes
for delete to authenticated using (user_id = (select auth.uid()));

create policy "Users read their notifications" on public.notifications
for select to authenticated using (user_id = (select auth.uid()));
create policy "Users mark their notifications as read" on public.notifications
for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "Conversation members read their conversations" on public.conversations
for select to authenticated using (public.is_conversation_member(id));
create policy "Users start conversations" on public.conversations
for insert to authenticated with check (created_by = (select auth.uid()));
create policy "Members see participants" on public.conversation_members
for select to authenticated using (public.is_conversation_member(conversation_id));
create policy "Conversation members read messages" on public.messages
for select to authenticated using (public.is_conversation_member(conversation_id));
create policy "Conversation members send their own messages" on public.messages
for insert to authenticated with check (sender_id = (select auth.uid()) and public.is_conversation_member(conversation_id));
create policy "Senders edit their own messages" on public.messages
for update to authenticated using (sender_id = (select auth.uid())) with check (sender_id = (select auth.uid()));
create policy "Senders delete their own messages" on public.messages
for delete to authenticated using (sender_id = (select auth.uid()));

create policy "Users file reports as themselves" on public.content_reports
for insert to authenticated with check (reporter_id = (select auth.uid()));
create policy "Users see only their own reports" on public.content_reports
for select to authenticated using (reporter_id = (select auth.uid()));
create policy "Users manage their own recent searches" on public.recent_searches
for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select, insert, update, delete on public.profiles, public.follows, public.posts, public.reels,
  public.post_likes, public.saved_posts, public.reel_likes, public.saved_reels, public.comments, public.comment_likes,
  public.notifications, public.conversations, public.conversation_members,
  public.messages, public.user_blocks, public.content_reports, public.recent_searches
to authenticated;
grant execute on function public.can_view_user(uuid) to authenticated;
grant execute on function public.can_view_reel(uuid) to authenticated;
grant execute on function public.can_discover_user(uuid) to authenticated;
grant execute on function public.is_conversation_member(uuid) to authenticated;
grant execute on function public.create_conversation_with(uuid) to authenticated;
grant execute on function public.mark_conversation_read(uuid) to authenticated;
grant execute on function public.delete_own_account() to authenticated;
revoke execute on function public.can_view_user(uuid), public.can_view_reel(uuid),
  public.can_discover_user(uuid), public.is_conversation_member(uuid),
  public.create_conversation_with(uuid), public.mark_conversation_read(uuid),
  public.delete_own_account() from public, anon;
revoke execute on function public.remove_follows_on_block() from public, anon;
grant execute on function public.can_view_user(uuid), public.can_view_reel(uuid),
  public.can_discover_user(uuid), public.is_conversation_member(uuid),
  public.create_conversation_with(uuid), public.mark_conversation_read(uuid),
  public.delete_own_account() to authenticated;
revoke update on public.follows from authenticated;
grant update (status) on public.follows to authenticated;
revoke update on public.comments, public.messages, public.notifications from authenticated;
grant update (body) on public.comments, public.messages to authenticated;
grant update (read_at) on public.notifications to authenticated;
revoke insert on public.conversations from authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('reels', 'reels', false, 104857600, array['video/mp4', 'video/webm', 'video/quicktime']),
  ('thumbnails', 'thumbnails', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Anyone can view profile photos" on storage.objects
for select to public using (bucket_id = 'avatars');
create policy "Users upload their own profile photos" on storage.objects
for insert to authenticated with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users update their own profile photos" on storage.objects
for update to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users delete their own profile photos" on storage.objects
for delete to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Users view permitted reel media" on storage.objects
for select to authenticated using (
  (bucket_id = 'reels' and exists (select 1 from public.reels r where r.video_path = name and public.can_view_reel(r.id)))
  or (bucket_id = 'thumbnails' and exists (select 1 from public.reels r where r.thumbnail_path = name and public.can_view_reel(r.id)))
);
create policy "Users upload their own reel media" on storage.objects
for insert to authenticated with check (
  bucket_id in ('reels', 'thumbnails')
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
create policy "Users update their own reel media" on storage.objects
for update to authenticated using (
  bucket_id in ('reels', 'thumbnails')
  and (storage.foldername(name))[1] = (select auth.uid())::text
) with check (
  bucket_id in ('reels', 'thumbnails')
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
create policy "Users delete their own reel media" on storage.objects
for delete to authenticated using (
  bucket_id in ('reels', 'thumbnails')
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

do $$
begin
  alter publication supabase_realtime add table public.messages;
  alter publication supabase_realtime add table public.notifications;
exception
  when duplicate_object then null;
end;
$$;
