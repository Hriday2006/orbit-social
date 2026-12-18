alter table public.posts
  add column if not exists media_type text check (media_type in ('image', 'video')),
  add column if not exists feeling text check (feeling is null or char_length(feeling) <= 60);

alter table public.posts drop constraint if exists posts_body_check;
alter table public.posts
  add constraint posts_body_check check (
    char_length(body) <= 2000
    and (char_length(trim(body)) >= 1 or media_path is not null or feeling is not null)
  );

create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  media_path text not null,
  media_type text not null check (media_type in ('image', 'video')),
  caption text not null default '' check (char_length(caption) <= 300),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  check (media_path like user_id::text || '/%')
);

create index if not exists stories_expires_user_idx
  on public.stories (expires_at desc, user_id);

alter table public.stories enable row level security;

drop policy if exists "Stories are visible to permitted viewers for 24 hours" on public.stories;
create policy "Stories are visible to permitted viewers for 24 hours" on public.stories
for select to authenticated using (
  expires_at > now()
  and public.can_view_user(user_id)
);

drop policy if exists "Users create their own stories" on public.stories;
create policy "Users create their own stories" on public.stories
for insert to authenticated with check (
  user_id = (select auth.uid())
  and media_path like (select auth.uid())::text || '/%'
);

drop policy if exists "Users delete their own stories" on public.stories;
create policy "Users delete their own stories" on public.stories
for delete to authenticated using (user_id = (select auth.uid()));

grant select, insert, delete on public.stories to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('stories', 'stories', false, 52428800, array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4', 'video/webm', 'video/quicktime']),
  ('post-media', 'post-media', false, 52428800, array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users view permitted story media" on storage.objects;
create policy "Users view permitted story media" on storage.objects
for select to authenticated using (
  bucket_id = 'stories'
  and exists (
    select 1 from public.stories s
    where s.media_path = name
      and s.expires_at > now()
      and public.can_view_user(s.user_id)
  )
);

drop policy if exists "Users upload their own story media" on storage.objects;
create policy "Users upload their own story media" on storage.objects
for insert to authenticated with check (
  bucket_id = 'stories'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Users update their own story media" on storage.objects;
create policy "Users update their own story media" on storage.objects
for update to authenticated using (
  bucket_id = 'stories'
  and (storage.foldername(name))[1] = (select auth.uid())::text
) with check (
  bucket_id = 'stories'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Users delete their own story media" on storage.objects;
create policy "Users delete their own story media" on storage.objects
for delete to authenticated using (
  bucket_id = 'stories'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Users view permitted post media" on storage.objects;
create policy "Users view permitted post media" on storage.objects
for select to authenticated using (
  bucket_id = 'post-media'
  and exists (
    select 1 from public.posts p
    where p.media_path = name
      and public.can_view_user(p.user_id)
  )
);

drop policy if exists "Users upload their own post media" on storage.objects;
create policy "Users upload their own post media" on storage.objects
for insert to authenticated with check (
  bucket_id = 'post-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Users update their own post media" on storage.objects;
create policy "Users update their own post media" on storage.objects
for update to authenticated using (
  bucket_id = 'post-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
) with check (
  bucket_id = 'post-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Users delete their own post media" on storage.objects;
create policy "Users delete their own post media" on storage.objects
for delete to authenticated using (
  bucket_id = 'post-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
