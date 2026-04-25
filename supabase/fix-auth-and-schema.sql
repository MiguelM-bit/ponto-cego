-- Legacy bootstrap kept for reference.
-- For the current PontoCego comments/reactions model, use:
--   1. supabase/migration-comments-reactions.sql for fresh setups
--   2. supabase/pontocego-reaction-system.sql for existing reactions tables

begin;

create extension if not exists pgcrypto;

-- Core profile table mapped to auth.users
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  avatar_url text,
  created_at timestamptz not null default now()
);

-- Ideas
create table if not exists public.ideas (
  id uuid primary key default gen_random_uuid(),
  content text not null check (char_length(content) between 1 and 200),
  user_id uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Tags
create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

-- N:N idea <-> tags
create table if not exists public.idea_tags (
  idea_id uuid not null references public.ideas(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (idea_id, tag_id)
);

-- Likes
create table if not exists public.likes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  idea_id uuid references public.ideas(id) on delete cascade,
  continuation_id uuid,
  created_at timestamptz not null default now(),
  constraint likes_user_idea_unique unique (user_id, idea_id),
  constraint likes_user_continuation_unique unique (user_id, continuation_id)
);

-- Idea continuations (threaded linearly via parent_id)
create table if not exists public.idea_continuations (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null references public.ideas(id) on delete cascade,
  parent_id uuid null,
  user_id uuid not null references public.users(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 200),
  created_at timestamptz not null default now()
);

-- Repair existing schemas (when tables were created earlier without constraints)
alter table public.users
  alter column id set not null,
  alter column username set not null;

alter table public.ideas
  alter column user_id drop default;

-- For legacy installs where likes existed before continuation support.
alter table public.likes
  add column if not exists continuation_id uuid;

-- Remove invalid/orphan rows before enforcing NOT NULL + FK constraints.
delete from public.idea_tags it
using public.ideas i
where it.idea_id = i.id and i.user_id is null;

delete from public.likes l
using public.ideas i
where l.idea_id = i.id and i.user_id is null;

delete from public.likes
where user_id is null
  or (idea_id is null and continuation_id is null);
delete from public.idea_tags where idea_id is null or tag_id is null;
delete from public.ideas where user_id is null;

delete from public.likes l
where not exists (select 1 from public.users u where u.id = l.user_id)
   or (
     l.idea_id is not null
     and not exists (select 1 from public.ideas i where i.id = l.idea_id)
   )
   or (
     l.continuation_id is not null
     and not exists (
       select 1 from public.idea_continuations c where c.id = l.continuation_id
     )
   );

delete from public.idea_tags it
where not exists (select 1 from public.ideas i where i.id = it.idea_id)
   or not exists (select 1 from public.tags t where t.id = it.tag_id);

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'idea_continuations_parent_id_fkey'
      and conrelid = 'public.idea_continuations'::regclass
  ) then
    alter table public.idea_continuations
      add constraint idea_continuations_parent_id_fkey
      foreign key (parent_id) references public.idea_continuations(id) on delete cascade;
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'ideas_user_id_fkey'
      and conrelid = 'public.ideas'::regclass
  ) then
    alter table public.ideas
      add constraint ideas_user_id_fkey
      foreign key (user_id) references public.users(id) on delete cascade;
  end if;
end $$;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'likes_user_id_fkey'
      and conrelid = 'public.likes'::regclass
  ) then
    alter table public.likes
      add constraint likes_user_id_fkey
      foreign key (user_id) references public.users(id) on delete cascade;
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'likes_idea_id_fkey'
      and conrelid = 'public.likes'::regclass
  ) then
    alter table public.likes
      add constraint likes_idea_id_fkey
      foreign key (idea_id) references public.ideas(id) on delete cascade;
  end if;
end $$;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'idea_tags_idea_id_fkey'
      and conrelid = 'public.idea_tags'::regclass
  ) then
    alter table public.idea_tags
      add constraint idea_tags_idea_id_fkey
      foreign key (idea_id) references public.ideas(id) on delete cascade;
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'idea_tags_tag_id_fkey'
      and conrelid = 'public.idea_tags'::regclass
  ) then
    alter table public.idea_tags
      add constraint idea_tags_tag_id_fkey
      foreign key (tag_id) references public.tags(id) on delete cascade;
  end if;
end $$;

alter table public.ideas alter column user_id set not null;
alter table public.likes alter column user_id set not null;
alter table public.idea_tags alter column idea_id set not null;
alter table public.idea_tags alter column tag_id set not null;
alter table public.idea_continuations alter column idea_id set not null;
alter table public.idea_continuations alter column user_id set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'likes_exactly_one_target'
      and conrelid = 'public.likes'::regclass
  ) then
    alter table public.likes
      add constraint likes_exactly_one_target
      check (
        (idea_id is not null and continuation_id is null)
        or (idea_id is null and continuation_id is not null)
      );
  end if;
end $$;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'likes_continuation_id_fkey'
      and conrelid = 'public.likes'::regclass
  ) then
    alter table public.likes
      add constraint likes_continuation_id_fkey
      foreign key (continuation_id) references public.idea_continuations(id) on delete cascade;
  end if;
end $$;

create index if not exists idx_ideas_created_at on public.ideas (created_at desc);
create index if not exists idx_ideas_user_id on public.ideas (user_id);
create index if not exists idx_tags_name on public.tags (name);
create index if not exists idx_likes_idea_id on public.likes (idea_id);
create index if not exists idx_likes_continuation_id on public.likes (continuation_id);
create index if not exists idx_likes_user_id on public.likes (user_id);
create index if not exists idx_idea_continuations_idea_id_created_at on public.idea_continuations (idea_id, created_at asc);
create index if not exists idx_idea_continuations_parent_id on public.idea_continuations (parent_id);

-- Ensure RLS is enabled
alter table public.users enable row level security;
alter table public.ideas enable row level security;
alter table public.tags enable row level security;
alter table public.idea_tags enable row level security;
alter table public.likes enable row level security;
alter table public.idea_continuations enable row level security;

-- Recreate policies idempotently

drop policy if exists users_select_all on public.users;
create policy users_select_all on public.users
for select using (true);

drop policy if exists users_insert_own on public.users;
create policy users_insert_own on public.users
for insert with check (auth.uid() = id);

drop policy if exists users_update_own on public.users;
create policy users_update_own on public.users
for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists ideas_select_all on public.ideas;
create policy ideas_select_all on public.ideas
for select using (true);

drop policy if exists ideas_insert_own on public.ideas;
create policy ideas_insert_own on public.ideas
for insert with check (auth.uid() = user_id);

drop policy if exists ideas_update_own on public.ideas;
create policy ideas_update_own on public.ideas
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists ideas_delete_own on public.ideas;
create policy ideas_delete_own on public.ideas
for delete using (auth.uid() = user_id);

drop policy if exists tags_select_all on public.tags;
create policy tags_select_all on public.tags
for select using (true);

drop policy if exists tags_insert_authenticated on public.tags;
create policy tags_insert_authenticated on public.tags
for insert with check (auth.uid() is not null);

drop policy if exists idea_tags_select_all on public.idea_tags;
create policy idea_tags_select_all on public.idea_tags
for select using (true);

drop policy if exists idea_tags_insert_authenticated on public.idea_tags;
create policy idea_tags_insert_authenticated on public.idea_tags
for insert with check (auth.uid() is not null);

drop policy if exists idea_tags_delete_authenticated on public.idea_tags;
create policy idea_tags_delete_authenticated on public.idea_tags
for delete using (auth.uid() is not null);

drop policy if exists likes_select_all on public.likes;
create policy likes_select_all on public.likes
for select using (true);

drop policy if exists likes_insert_own on public.likes;
create policy likes_insert_own on public.likes
for insert with check (auth.uid() = user_id);

drop policy if exists likes_delete_own on public.likes;
create policy likes_delete_own on public.likes
for delete using (auth.uid() = user_id);

drop policy if exists idea_continuations_select_all on public.idea_continuations;
create policy idea_continuations_select_all on public.idea_continuations
for select using (true);

drop policy if exists idea_continuations_insert_own on public.idea_continuations;
create policy idea_continuations_insert_own on public.idea_continuations
for insert with check (auth.uid() = user_id);

drop policy if exists idea_continuations_update_own on public.idea_continuations;
create policy idea_continuations_update_own on public.idea_continuations
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists idea_continuations_delete_own on public.idea_continuations;
create policy idea_continuations_delete_own on public.idea_continuations
for delete using (auth.uid() = user_id);

-- Robust profile auto-create after auth signup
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

-- Backfill profiles for existing auth users (safe)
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

-- Force PostgREST to refresh relationships in schema cache.
notify pgrst, 'reload schema';

commit;
