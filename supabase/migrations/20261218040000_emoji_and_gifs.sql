alter table public.messages
  add column if not exists media_url text
    check (media_url is null or (media_url ~ '^https://' and char_length(media_url) <= 2048));

alter table public.messages drop constraint if exists messages_message_type_check;
alter table public.messages
  add constraint messages_message_type_check
  check (message_type in ('text', 'post_share', 'reel_share', 'gif'));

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
        and media_url is null
      )
      or (
        message_type = 'post_share'
        and shared_reel_id is null
        and media_url is null
      )
      or (
        message_type = 'reel_share'
        and shared_post_id is null
        and media_url is null
      )
      or (
        message_type = 'gif'
        and media_url is not null
        and shared_post_id is null
        and shared_reel_id is null
      )
    )
  );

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

alter table public.comments
  alter column body set default '',
  add column if not exists gif_url text
    check (gif_url is null or (gif_url ~ '^https://' and char_length(gif_url) <= 2048));

alter table public.comments drop constraint if exists comments_body_check;
alter table public.comments drop constraint if exists comments_content_check;
alter table public.comments
  add constraint comments_content_check check (
    char_length(body) <= 1000
    and (char_length(trim(body)) >= 1 or gif_url is not null)
  );

alter table public.posts
  alter column body set default '',
  add column if not exists gif_url text
    check (gif_url is null or (gif_url ~ '^https://' and char_length(gif_url) <= 2048));

alter table public.posts drop constraint if exists posts_body_check;
alter table public.posts
  add constraint posts_body_check check (
    char_length(body) <= 2000
    and (
      char_length(trim(body)) >= 1
      or media_path is not null
      or gif_url is not null
      or feeling is not null
    )
  );
