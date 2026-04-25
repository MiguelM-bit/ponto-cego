-- PontoCego: authentication hardening for write policies
-- Run after the base schema migrations.

begin;

alter table if exists public.ideas enable row level security;
alter table if exists public.comments enable row level security;
alter table if exists public.reactions enable row level security;

drop policy if exists ideas_insert_own on public.ideas;
create policy ideas_insert_own on public.ideas
for insert
with check (auth.uid() = user_id);

drop policy if exists ideas_update_own on public.ideas;
create policy ideas_update_own on public.ideas
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists ideas_delete_own on public.ideas;
create policy ideas_delete_own on public.ideas
for delete
using (auth.uid() = user_id);

drop policy if exists comments_insert_own on public.comments;
create policy comments_insert_own on public.comments
for insert
with check (auth.uid() = user_id);

drop policy if exists comments_update_own on public.comments;
create policy comments_update_own on public.comments
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists comments_delete_own on public.comments;
create policy comments_delete_own on public.comments
for delete
using (auth.uid() = user_id);

drop policy if exists reactions_insert_own on public.reactions;
create policy reactions_insert_own on public.reactions
for insert
with check (auth.uid() = user_id);

drop policy if exists reactions_update_own on public.reactions;
create policy reactions_update_own on public.reactions
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists reactions_delete_own on public.reactions;
create policy reactions_delete_own on public.reactions
for delete
using (auth.uid() = user_id);

notify pgrst, 'reload schema';

commit;