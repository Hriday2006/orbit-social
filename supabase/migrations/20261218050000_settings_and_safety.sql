create table if not exists public.user_settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  notify_likes boolean not null default true,
  notify_comments boolean not null default true,
  notify_follows boolean not null default true,
  notify_messages boolean not null default true,
  pause_all_notifications boolean not null default false,
  story_audience text not null default 'everyone'
    check (story_audience in ('everyone', 'close_friends')),
  allow_story_replies text not null default 'everyone'
    check (allow_story_replies in ('everyone', 'followers', 'off')),
  archive_stories boolean not null default true,
  who_can_message text not null default 'everyone'
    check (who_can_message in ('everyone', 'followers', 'none')),
  show_read_receipts boolean not null default true,
  who_can_comment text not null default 'everyone'
    check (who_can_comment in ('everyone', 'followers', 'none')),
  filter_hidden_words boolean not null default true,
  who_can_tag text not null default 'everyone'
    check (who_can_tag in ('everyone', 'followers', 'none')),
  who_can_mention text not null default 'everyone'
    check (who_can_mention in ('everyone', 'followers', 'none')),
  hide_like_counts boolean not null default false,
  appearance text not null default 'system'
    check (appearance in ('system', 'light', 'dark')),
  language text not null default 'en'
    check (language in ('en', 'es', 'fr', 'de', 'hi', 'ja')),
  reduced_motion boolean not null default false,
  high_contrast boolean not null default false,
  auto_captions boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists user_settings_set_updated_at on public.user_settings;
create trigger user_settings_set_updated_at
before update on public.user_settings
for each row execute function public.set_updated_at();

alter table public.user_settings enable row level security;

drop policy if exists "Users read only their own settings" on public.user_settings;
create policy "Users read only their own settings" on public.user_settings
for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "Users insert only their own settings" on public.user_settings;
create policy "Users insert only their own settings" on public.user_settings
for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists "Users update only their own settings" on public.user_settings;
create policy "Users update only their own settings" on public.user_settings
for update to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "Users delete only their own settings" on public.user_settings;
create policy "Users delete only their own settings" on public.user_settings
for delete to authenticated using (user_id = (select auth.uid()));

create table if not exists public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create index if not exists blocks_blocked_idx on public.blocks (blocked_id, blocker_id);

alter table public.blocks enable row level security;

drop policy if exists "Users manage only their own blocks" on public.blocks;
create policy "Users manage only their own blocks" on public.blocks
for all to authenticated
using (blocker_id = (select auth.uid()))
with check (blocker_id = (select auth.uid()));

create table if not exists public.mutes (
  muter_id uuid not null references public.profiles (id) on delete cascade,
  muted_id uuid not null references public.profiles (id) on delete cascade,
  mute_posts boolean not null default true,
  mute_stories boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (muter_id, muted_id),
  check (muter_id <> muted_id)
);

alter table public.mutes enable row level security;

drop policy if exists "Users manage only their own mutes" on public.mutes;
create policy "Users manage only their own mutes" on public.mutes
for all to authenticated
using (muter_id = (select auth.uid()))
with check (muter_id = (select auth.uid()));

create table if not exists public.close_friends (
  user_id uuid not null references public.profiles (id) on delete cascade,
  friend_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);

create index if not exists close_friends_friend_idx on public.close_friends (friend_id, user_id);

alter table public.close_friends enable row level security;

drop policy if exists "Users manage only their own close friends" on public.close_friends;
create policy "Users manage only their own close friends" on public.close_friends
for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create table if not exists public.hidden_words (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  word text not null check (char_length(trim(word)) between 1 and 80),
  hide_comments boolean not null default true,
  hide_messages boolean not null default true,
  created_at timestamptz not null default now(),
  unique (user_id, word)
);

alter table public.hidden_words enable row level security;

drop policy if exists "Users manage only their own hidden words" on public.hidden_words;
create policy "Users manage only their own hidden words" on public.hidden_words
for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create table if not exists public.restricted_accounts (
  user_id uuid not null references public.profiles (id) on delete cascade,
  restricted_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, restricted_id),
  check (user_id <> restricted_id)
);

alter table public.restricted_accounts enable row level security;

drop policy if exists "Users manage only their own restricted accounts" on public.restricted_accounts;
create policy "Users manage only their own restricted accounts" on public.restricted_accounts
for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

grant select, insert, update, delete on
  public.user_settings,
  public.blocks,
  public.mutes,
  public.close_friends,
  public.hidden_words,
  public.restricted_accounts
to authenticated;

insert into public.user_settings (user_id)
select p.id from public.profiles p
on conflict (user_id) do nothing;

insert into public.blocks (blocker_id, blocked_id, created_at)
select blocker_id, blocked_id, created_at from public.user_blocks
on conflict (blocker_id, blocked_id) do nothing;

create or replace function public.create_settings_for_new_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_settings (user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists create_settings_after_profile on public.profiles;
create trigger create_settings_after_profile
after insert on public.profiles
for each row execute function public.create_settings_for_new_profile();

create or replace function public.sync_blocks_after_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.follows
  where (follower_id = new.blocker_id and following_id = new.blocked_id)
     or (follower_id = new.blocked_id and following_id = new.blocker_id);

  insert into public.user_blocks (blocker_id, blocked_id)
  values (new.blocker_id, new.blocked_id)
  on conflict (blocker_id, blocked_id) do nothing;
  return new;
end;
$$;

drop trigger if exists sync_blocks_after_insert_trg on public.blocks;
create trigger sync_blocks_after_insert_trg
after insert on public.blocks
for each row execute function public.sync_blocks_after_insert();

create or replace function public.sync_blocks_after_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.user_blocks
  where blocker_id = old.blocker_id and blocked_id = old.blocked_id;
  return old;
end;
$$;

drop trigger if exists sync_blocks_after_delete_trg on public.blocks;
create trigger sync_blocks_after_delete_trg
after delete on public.blocks
for each row execute function public.sync_blocks_after_delete();

create or replace function public.can_view_user(target_user uuid)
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
        select 1 from public.blocks b
        where (b.blocker_id = (select auth.uid()) and b.blocked_id = p.id)
           or (b.blocker_id = p.id and b.blocked_id = (select auth.uid()))
      )
      and not exists (
        select 1 from public.user_blocks ub
        where (ub.blocker_id = (select auth.uid()) and ub.blocked_id = p.id)
           or (ub.blocker_id = p.id and ub.blocked_id = (select auth.uid()))
      )
  );
$$;

create or replace function public.can_discover_user(target_user uuid)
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
        or (
          not exists (
            select 1 from public.blocks b
            where (b.blocker_id = (select auth.uid()) and b.blocked_id = p.id)
               or (b.blocker_id = p.id and b.blocked_id = (select auth.uid()))
          )
          and not exists (
            select 1 from public.user_blocks ub
            where (ub.blocker_id = (select auth.uid()) and ub.blocked_id = p.id)
               or (ub.blocker_id = p.id and ub.blocked_id = (select auth.uid()))
          )
        )
      )
  );
$$;

create or replace function public.is_conversation_member(target_conversation uuid)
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
      and m.hidden_at is null
  ) and not exists (
    select 1
    from public.conversation_members own_member
    join public.conversation_members other_member
      on other_member.conversation_id = own_member.conversation_id
     and other_member.user_id <> own_member.user_id
    where own_member.conversation_id = target_conversation
      and own_member.user_id = (select auth.uid())
      and (
        exists (
          select 1 from public.blocks b
          where (b.blocker_id = own_member.user_id and b.blocked_id = other_member.user_id)
             or (b.blocker_id = other_member.user_id and b.blocked_id = own_member.user_id)
        )
        or exists (
          select 1 from public.user_blocks ub
          where (ub.blocker_id = own_member.user_id and ub.blocked_id = other_member.user_id)
             or (ub.blocker_id = other_member.user_id and ub.blocked_id = own_member.user_id)
        )
      )
  );
$$;

create or replace function public.can_message_user(sender uuid, recipient uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  policy_mode text;
begin
  if sender is null or recipient is null or sender = recipient then
    return false;
  end if;

  if exists (
    select 1 from public.blocks b
    where (b.blocker_id = sender and b.blocked_id = recipient)
       or (b.blocker_id = recipient and b.blocked_id = sender)
  ) or exists (
    select 1 from public.user_blocks ub
    where (ub.blocker_id = sender and ub.blocked_id = recipient)
       or (ub.blocker_id = recipient and ub.blocked_id = sender)
  ) then
    return false;
  end if;

  select coalesce(s.who_can_message, 'everyone') into policy_mode
  from public.user_settings s
  where s.user_id = recipient;

  if policy_mode = 'none' then
    return false;
  end if;

  if policy_mode = 'followers' then
    return exists (
      select 1 from public.follows f
      where (
        (f.follower_id = sender and f.following_id = recipient)
        or (f.follower_id = recipient and f.following_id = sender)
      )
      and f.status = 'accepted'
    );
  end if;

  return true;
end;
$$;

create or replace function public.can_comment_on_user(commenter uuid, content_owner uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  policy_mode text;
begin
  if commenter is null or content_owner is null then
    return false;
  end if;
  if commenter = content_owner then
    return true;
  end if;
  if not public.can_view_user(content_owner) then
    return false;
  end if;

  select coalesce(s.who_can_comment, 'everyone') into policy_mode
  from public.user_settings s
  where s.user_id = content_owner;

  if policy_mode = 'none' then
    return false;
  end if;

  if policy_mode = 'followers' then
    return exists (
      select 1 from public.follows f
      where f.follower_id = commenter
        and f.following_id = content_owner
        and f.status = 'accepted'
    );
  end if;

  return true;
end;
$$;

create or replace function public.create_conversation_with(target_user uuid)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  conversation uuid;
  policy_mode text;
begin
  if auth.uid() is null or target_user = auth.uid() then
    raise exception 'A valid conversation participant is required.';
  end if;
  if not public.can_discover_user(target_user) then
    raise exception 'This account is not available for messaging.';
  end if;

  select coalesce(s.who_can_message, 'everyone') into policy_mode
  from public.user_settings s
  where s.user_id = target_user;

  if not public.can_message_user(auth.uid(), target_user) then
    if policy_mode = 'none' then
      raise exception 'This person has turned off incoming messages.';
    elsif policy_mode = 'followers' then
      raise exception 'This person only accepts messages from accepted followers.';
    else
      raise exception 'This account is not available for messaging.';
    end if;
  end if;

  select m1.conversation_id into conversation
  from public.conversation_members m1
  join public.conversation_members m2
    on m2.conversation_id = m1.conversation_id
  where m1.user_id = (select auth.uid())
    and m2.user_id = target_user
    and (
      select count(*)
      from public.conversation_members m3
      where m3.conversation_id = m1.conversation_id
    ) = 2
  limit 1;

  if conversation is not null then
    update public.conversation_members
    set hidden_at = null
    where conversation_id = conversation
      and user_id = (select auth.uid());
    return conversation;
  end if;

  insert into public.conversations (created_by) values (auth.uid()) returning id into conversation;
  insert into public.conversation_members (conversation_id, user_id)
  values (conversation, auth.uid()), (conversation, target_user);
  return conversation;
end;
$$;

drop policy if exists "Comments are visible with their content" on public.comments;
create policy "Comments are visible with their content" on public.comments
for select to authenticated using (
  (
    (post_id is not null and exists (select 1 from public.posts p where p.id = post_id and public.can_view_user(p.user_id)))
    or (reel_id is not null and public.can_view_reel(reel_id))
  )
);

drop policy if exists "Users comment as themselves" on public.comments;
create policy "Users comment as themselves" on public.comments
for insert to authenticated with check (
  user_id = (select auth.uid())
  and (
    (post_id is not null and exists (select 1 from public.posts p where p.id = post_id and public.can_comment_on_user((select auth.uid()), p.user_id)))
    or (reel_id is not null and public.can_view_reel(reel_id) and exists (select 1 from public.reels r where r.id = reel_id and public.can_comment_on_user((select auth.uid()), r.user_id)))
  )
);

drop policy if exists "Conversation members send their own messages" on public.messages;
create policy "Conversation members send their own messages" on public.messages
for insert to authenticated with check (
  sender_id = (select auth.uid())
  and public.is_conversation_member(conversation_id)
  and not exists (
    select 1
    from public.conversation_members other_m
    where other_m.conversation_id = conversation_id
      and other_m.user_id <> (select auth.uid())
      and not public.can_message_user((select auth.uid()), other_m.user_id)
  )
  and (
    (
      message_type = 'text'
      and shared_post_id is null
      and shared_reel_id is null
      and media_url is null
    )
    or (
      message_type = 'post_share'
      and shared_post_id is not null
      and shared_reel_id is null
      and media_url is null
      and exists (
        select 1 from public.posts p
        where p.id = shared_post_id
          and public.can_view_user(p.user_id)
      )
    )
    or (
      message_type = 'reel_share'
      and shared_reel_id is not null
      and shared_post_id is null
      and media_url is null
      and public.can_view_reel(shared_reel_id)
    )
    or (
      message_type = 'gif'
      and media_url is not null
      and shared_post_id is null
      and shared_reel_id is null
    )
  )
);

alter table public.stories
  add column if not exists audience text not null default 'everyone'
    check (audience in ('everyone', 'close_friends'));

drop policy if exists "Stories are visible to permitted viewers for 24 hours" on public.stories;
create policy "Stories are visible to permitted viewers for 24 hours" on public.stories
for select to authenticated using (
  user_id = (select auth.uid())
  or (
    expires_at > now()
    and public.can_view_user(user_id)
    and (
      audience = 'everyone'
      or exists (
        select 1 from public.close_friends cf
        where cf.user_id = stories.user_id
          and cf.friend_id = (select auth.uid())
      )
    )
  )
);

drop policy if exists "Users view permitted story media" on storage.objects;
create policy "Users view permitted story media" on storage.objects
for select to authenticated using (
  bucket_id = 'stories'
  and exists (
    select 1 from public.stories s
    where s.media_path = name
      and (
        s.user_id = (select auth.uid())
        or (
          s.expires_at > now()
          and public.can_view_user(s.user_id)
          and (
            s.audience = 'everyone'
            or exists (
              select 1 from public.close_friends cf
              where cf.user_id = s.user_id
                and cf.friend_id = (select auth.uid())
            )
          )
        )
      )
  )
);

alter table public.content_reports
  add column if not exists category text not null default 'content';

alter table public.content_reports drop constraint if exists content_reports_check;

revoke execute on function public.can_message_user(uuid, uuid), public.can_comment_on_user(uuid, uuid) from public, anon;
grant execute on function public.can_message_user(uuid, uuid) to authenticated;
grant execute on function public.can_comment_on_user(uuid, uuid) to authenticated;
revoke execute on function public.create_settings_for_new_profile() from public, anon, authenticated;
revoke execute on function public.sync_blocks_after_insert() from public, anon, authenticated;
revoke execute on function public.sync_blocks_after_delete() from public, anon, authenticated;
