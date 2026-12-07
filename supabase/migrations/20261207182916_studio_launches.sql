create table public.studio_launches (
  user_id uuid primary key references auth.users(id) on delete cascade,
  brief jsonb not null check (jsonb_typeof(brief) = 'object' and octet_length(brief::text) <= 4096),
  test_checkout text check (test_checkout ~ '^cs_test_[A-Za-z0-9]+$' and length(test_checkout) <= 150),
  live_checkout text check (live_checkout ~ '^cs_live_[A-Za-z0-9]+$' and length(live_checkout) <= 150),
  created_at timestamptz not null default now()
);
alter table public.studio_launches enable row level security;
revoke all on public.studio_launches from public, anon, authenticated;
grant select, insert, update on public.studio_launches to authenticated;
create policy studio_launch_owner on public.studio_launches for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
