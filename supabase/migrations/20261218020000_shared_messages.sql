alter table public.messages
  alter column body set default '',
  add column if not exists message_type text not null default 'text'
    check (message_type in ('text', 'post_share', 'reel_share')),
  add column if not exists shared_post_id uuid references public.posts (id) on delete set null,
  add column if not exists shared_reel_id uuid references public.reels (id) on delete set null;

alter table public.messages drop constraint if exists messages_body_check;
alter table public.messages drop constraint if exists messages_content_check;
alter table public.messages
  add constraint messages_content_check check (
    char_length(body) <= 4000
    and (
      (
        message_type = 'text'
        and char_length(trim(body)) >= 1
        and shared_post_id is null
        and shared_reel_id is null
      )
      or (
        message_type = 'post_share'
        and shared_reel_id is null
      )
      or (
        message_type = 'reel_share'
        and shared_post_id is null
      )
    )
  );

create index if not exists messages_shared_post_idx
  on public.messages (shared_post_id)
  where shared_post_id is not null;

create index if not exists messages_shared_reel_idx
  on public.messages (shared_reel_id)
  where shared_reel_id is not null;

drop policy if exists "Conversation members send their own messages" on public.messages;
create policy "Conversation members send their own messages" on public.messages
for insert to authenticated with check (
  sender_id = (select auth.uid())
  and public.is_conversation_member(conversation_id)
  and (
    (
      message_type = 'text'
      and shared_post_id is null
      and shared_reel_id is null
    )
    or (
      message_type = 'post_share'
      and shared_post_id is not null
      and shared_reel_id is null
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
      and public.can_view_reel(shared_reel_id)
    )
  )
);
