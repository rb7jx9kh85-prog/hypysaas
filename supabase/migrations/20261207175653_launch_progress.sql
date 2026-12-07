create table public.launch_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null check (
    jsonb_typeof(state) = 'object' and octet_length(state::text) <= 32768
  ),
  updated_at timestamptz not null default now()
);

alter table public.launch_progress enable row level security;
revoke all on public.launch_progress from public, anon, authenticated;
grant select, insert, update, delete on public.launch_progress to authenticated;

create policy launch_progress_select on public.launch_progress
  for select to authenticated using ((select auth.uid()) = user_id);
create policy launch_progress_insert on public.launch_progress
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy launch_progress_update on public.launch_progress
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy launch_progress_delete on public.launch_progress
  for delete to authenticated using ((select auth.uid()) = user_id);
