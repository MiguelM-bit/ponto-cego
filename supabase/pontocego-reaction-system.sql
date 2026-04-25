-- PontoCego: expressive reactions update
-- Run this after the existing comments/reactions migration if the table already exists.

begin;

create extension if not exists pgcrypto;

create table if not exists public.reactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  idea_id uuid null references public.ideas(id) on delete cascade,
  comment_id uuid null references public.comments(id) on delete cascade,
  type text not null,
  created_at timestamptz not null default now()
);

alter table public.reactions
  drop constraint if exists reactions_user_target_type_unique;

alter table public.reactions
  drop constraint if exists reactions_type_check;

delete from public.reactions
where type not in ('owl_confirm', 'bitter_coffee', 'clown_fic', 'get_popcorn', 'system_down', 'shhh');

alter table public.reactions
  add constraint reactions_type_check
  check (type in ('owl_confirm', 'bitter_coffee', 'clown_fic', 'get_popcorn', 'system_down', 'shhh'));

alter table public.reactions
  drop constraint if exists reactions_exactly_one_target;

delete from public.reactions
where (idea_id is null and comment_id is null)
   or (idea_id is not null and comment_id is not null);

alter table public.reactions
  add constraint reactions_exactly_one_target
  check (
    (idea_id is not null and comment_id is null)
    or (idea_id is null and comment_id is not null)
  );

delete from public.reactions reactions_to_delete
using public.reactions reactions_to_keep
where reactions_to_delete.id > reactions_to_keep.id
  and reactions_to_delete.user_id = reactions_to_keep.user_id
  and reactions_to_delete.type = reactions_to_keep.type
  and reactions_to_delete.idea_id is not distinct from reactions_to_keep.idea_id
  and reactions_to_delete.comment_id is not distinct from reactions_to_keep.comment_id;

drop index if exists public.idx_reactions_user_idea_type_unique;
drop index if exists public.idx_reactions_user_comment_type_unique;

create unique index if not exists idx_reactions_user_idea_type_unique
  on public.reactions (user_id, idea_id, type)
  where idea_id is not null;

create unique index if not exists idx_reactions_user_comment_type_unique
  on public.reactions (user_id, comment_id, type)
  where comment_id is not null;

create index if not exists idx_reactions_idea_id_type on public.reactions (idea_id, type);
create index if not exists idx_reactions_comment_id_type on public.reactions (comment_id, type);
create index if not exists idx_reactions_user_id on public.reactions (user_id);

notify pgrst, 'reload schema';

commit;