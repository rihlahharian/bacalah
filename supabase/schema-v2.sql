-- Bacalah2 V2: one private JSON library row per authenticated user.
create table if not exists public.user_library (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.user_library enable row level security;
drop policy if exists "Users can view their own library" on public.user_library;
create policy "Users can view their own library" on public.user_library for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users can insert their own library" on public.user_library;
create policy "Users can insert their own library" on public.user_library for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can update their own library" on public.user_library;
create policy "Users can update their own library" on public.user_library for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update on public.user_library to authenticated;
