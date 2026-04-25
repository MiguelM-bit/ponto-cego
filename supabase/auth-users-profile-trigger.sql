-- PontoCego: ensure every auth user has a public.users profile row.
-- Run this once in Supabase SQL Editor.

begin;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_username text;
  final_username text;
begin
  base_username := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    nullif(split_part(new.email, '@', 1), ''),
    'user'
  );

  base_username := lower(regexp_replace(base_username, '[^a-zA-Z0-9_]+', '_', 'g'));
  final_username := left(base_username, 24) || '_' || left(replace(new.id::text, '-', ''), 6);

  insert into public.users (id, username)
  values (new.id, final_username)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

insert into public.users (id, username)
select
  au.id,
  left(
    lower(
      regexp_replace(
        coalesce(nullif(split_part(au.email, '@', 1), ''), 'user'),
        '[^a-zA-Z0-9_]+',
        '_',
        'g'
      )
    ),
    24
  ) || '_' || left(replace(au.id::text, '-', ''), 6)
from auth.users au
left join public.users pu on pu.id = au.id
where pu.id is null;

notify pgrst, 'reload schema';

commit;