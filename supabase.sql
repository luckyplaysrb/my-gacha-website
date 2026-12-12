-- Run this once in Supabase -> SQL Editor.
create table if not exists public.player_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  save_data jsonb not null default '{"coins":500,"owned":{}}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.player_saves enable row level security;

create policy "Players can read their own save"
on public.player_saves for select
using (auth.uid() = user_id);

create policy "Players can create their own save"
on public.player_saves for insert
with check (auth.uid() = user_id);

create policy "Players can update their own save"
on public.player_saves for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);
