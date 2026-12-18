alter table public.conversation_members
  add column if not exists hidden_at timestamptz,
  add column if not exists cleared_at timestamptz;

create index if not exists conversation_members_user_active_idx
  on public.conversation_members (user_id, hidden_at, conversation_id);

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
    join public.user_blocks b
      on (b.blocker_id = own_member.user_id and b.blocked_id = other_member.user_id)
      or (b.blocker_id = other_member.user_id and b.blocked_id = own_member.user_id)
    where own_member.conversation_id = target_conversation
      and own_member.user_id = (select auth.uid())
  );
$$;

drop policy if exists "Conversation members read messages" on public.messages;
create policy "Conversation members read messages" on public.messages
for select to authenticated using (
  public.is_conversation_member(conversation_id)
  and not exists (
    select 1
    from public.conversation_members cm
    where cm.conversation_id = messages.conversation_id
      and cm.user_id = (select auth.uid())
      and cm.cleared_at is not null
      and messages.created_at <= cm.cleared_at
  )
);

create or replace function public.create_conversation_with(target_user uuid)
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

create or replace function public.remove_conversation_from_inbox(target_conversation uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if auth.uid() is null then
    raise exception 'You must be signed in.';
  end if;

  update public.conversation_members
  set hidden_at = now(),
      cleared_at = now()
  where conversation_id = target_conversation
    and user_id = (select auth.uid());

  if not found then
    raise exception 'Conversation not found in your inbox.';
  end if;
end;
$$;

create or replace function public.unhide_conversation_on_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.conversation_members
  set hidden_at = null
  where conversation_id = new.conversation_id
    and hidden_at is not null;
  return new;
end;
$$;

drop trigger if exists unhide_conversation_after_message on public.messages;
create trigger unhide_conversation_after_message
after insert on public.messages
for each row execute function public.unhide_conversation_on_message();

revoke execute on function public.remove_conversation_from_inbox(uuid) from public, anon;
grant execute on function public.remove_conversation_from_inbox(uuid) to authenticated;
revoke execute on function public.unhide_conversation_on_message() from public, anon;
