-- GiveMeAIdeia: Refactor to Comments + Reactions System
-- Run this in Supabase SQL Editor after backing up existing data.

begin;

create extension if not exists pgcrypto;

-- ============================================================================
-- 1. DROP OLD CONTINUATION/LIKE TABLES (if exist)
-- ============================================================================

drop table if exists public.idea_continuations cascade;
drop table if exists public.likes cascade;

-- ============================================================================
-- 2. CREATE COMMENTS TABLE (replaces continuations)
-- ============================================================================

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null references public.ideas(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 200),
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 3. CREATE REACTIONS TABLE
-- ============================================================================

create table if not exists public.reactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  idea_id uuid null references public.ideas(id) on delete cascade,
  comment_id uuid null references public.comments(id) on delete cascade,
  type text not null check (type in ('owl_confirm', 'bitter_coffee', 'clown_fic', 'get_popcorn', 'system_down', 'shhh')),
  created_at timestamptz not null default now(),
  constraint reactions_exactly_one_target check (
    (idea_id is not null and comment_id is null)
    or (idea_id is null and comment_id is not null)
  )
);

create unique index if not exists idx_reactions_user_idea_type_unique
  on public.reactions (user_id, idea_id, type)
  where idea_id is not null;

create unique index if not exists idx_reactions_user_comment_type_unique
  on public.reactions (user_id, comment_id, type)
  where comment_id is not null;

-- ============================================================================
-- 4. CREATE INDEXES
-- ============================================================================

create index if not exists idx_comments_idea_id_created_at on public.comments (idea_id, created_at asc);
create index if not exists idx_comments_user_id on public.comments (user_id);
create index if not exists idx_reactions_idea_id_type on public.reactions (idea_id, type);
create index if not exists idx_reactions_comment_id_type on public.reactions (comment_id, type);
create index if not exists idx_reactions_user_id on public.reactions (user_id);

-- ============================================================================
-- 5. ENABLE ROW LEVEL SECURITY
-- ============================================================================

alter table public.comments enable row level security;
alter table public.reactions enable row level security;

-- ============================================================================
-- 6. CREATE RLS POLICIES FOR COMMENTS
-- ============================================================================

drop policy if exists comments_select_all on public.comments;
create policy comments_select_all on public.comments
for select using (true);

drop policy if exists comments_insert_own on public.comments;
create policy comments_insert_own on public.comments
for insert with check (auth.uid() = user_id);

drop policy if exists comments_update_own on public.comments;
create policy comments_update_own on public.comments
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists comments_delete_own on public.comments;
create policy comments_delete_own on public.comments
for delete using (auth.uid() = user_id);

-- ============================================================================
-- 7. CREATE RLS POLICIES FOR REACTIONS
-- ============================================================================

drop policy if exists reactions_select_all on public.reactions;
create policy reactions_select_all on public.reactions
for select using (true);

drop policy if exists reactions_insert_own on public.reactions;
create policy reactions_insert_own on public.reactions
for insert with check (auth.uid() = user_id);

drop policy if exists reactions_delete_own on public.reactions;
create policy reactions_delete_own on public.reactions
for delete using (auth.uid() = user_id);

-- ============================================================================
-- 8. FORCE SCHEMA RELOAD
-- ============================================================================

notify pgrst, 'reload schema';

commit;
