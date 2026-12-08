create table public.studio_ai_reservations (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table public.studio_ai_outputs (
  user_id uuid primary key references public.studio_ai_reservations(user_id) on delete cascade,
  fingerprint text not null check (fingerprint ~ '^[0-9a-f]{64}$'),
  copy jsonb not null check (jsonb_typeof(copy) = 'object' and octet_length(copy::text) <= 12000)
);
alter table public.studio_ai_reservations enable row level security;
alter table public.studio_ai_outputs enable row level security;
revoke all on public.studio_ai_reservations, public.studio_ai_outputs from public, anon, authenticated;
grant insert on public.studio_ai_reservations to authenticated;
grant select, insert on public.studio_ai_outputs to authenticated;
create policy reserve_once on public.studio_ai_reservations for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy read_own_studio_copy on public.studio_ai_outputs for select to authenticated
  using ((select auth.uid()) = user_id);
create policy insert_own_studio_copy on public.studio_ai_outputs for insert to authenticated
  with check ((select auth.uid()) = user_id);
