create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  raw_handle text;
  requested_username text;
  username_value text;
  display_name_value text;
begin
  raw_handle := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    split_part(coalesce(new.email, ''), '@', 1)
  );
  requested_username := lower(regexp_replace(raw_handle, '[^a-z0-9._]', '', 'g'));
  if char_length(requested_username) < 3 then
    requested_username := 'member' || substr(replace(new.id::text, '-', ''), 1, 10);
  end if;

  username_value := left(requested_username, 21);
  if exists (select 1 from public.profiles p where p.username = username_value) then
    username_value := left(username_value, 20) || substr(replace(new.id::text, '-', ''), 1, 8);
  end if;

  display_name_value := left(
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
      nullif(trim(split_part(coalesce(new.email, ''), '@', 1)), ''),
      'Orbit member'
    ),
    60
  );

  insert into public.profiles (id, username, display_name)
  values (new.id, username_value, display_name_value)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists create_profile_after_signup on auth.users;
create trigger create_profile_after_signup
after insert on auth.users
for each row execute function public.create_profile_for_new_user();

insert into public.profiles (id, username, display_name)
select
  u.id,
  case
    when char_length(lower(regexp_replace(split_part(coalesce(u.email, ''), '@', 1), '[^a-z0-9._]', '', 'g'))) >= 3
      and not exists (
        select 1 from public.profiles existing
        where existing.username = left(lower(regexp_replace(split_part(coalesce(u.email, ''), '@', 1), '[^a-z0-9._]', '', 'g')), 21)
      )
      then left(lower(regexp_replace(split_part(coalesce(u.email, ''), '@', 1), '[^a-z0-9._]', '', 'g')), 21)
    else 'member' || substr(replace(u.id::text, '-', ''), 1, 12)
  end,
  left(coalesce(nullif(trim(u.raw_user_meta_data ->> 'display_name'), ''), nullif(split_part(coalesce(u.email, ''), '@', 1), ''), 'Orbit member'), 60)
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null
on conflict (id) do nothing;

revoke execute on function public.create_profile_for_new_user() from public, anon, authenticated;
