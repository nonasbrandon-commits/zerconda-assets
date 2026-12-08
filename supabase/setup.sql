-- Zerconda accounts. Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
create extension if not exists citext;

-- Public: who exists (usernames are shown to other players and must be unique).
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username citext not null unique
    check (char_length(username) between 3 and 24 and username ~ '^[A-Za-z0-9_. -]+$'),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "usernames are public" on public.profiles;
create policy "usernames are public" on public.profiles for select using (true);

-- Private: each player's saved character and settings. Only the player can read or write their row.
create table if not exists public.player_saves (
  id uuid primary key references auth.users (id) on delete cascade,
  appearance jsonb,   -- body, hair, clothes (the game's zerconda-player-appearance-v1)
  settings jsonb,     -- display name, graphics, sound (the game's zerconda-profile-settings-v1)
  updated_at timestamptz not null default now()
);
alter table public.player_saves enable row level security;
drop policy if exists "own save: read" on public.player_saves;
drop policy if exists "own save: write" on public.player_saves;
drop policy if exists "own save: update" on public.player_saves;
create policy "own save: read" on public.player_saves for select using (auth.uid() = id);
create policy "own save: write" on public.player_saves for insert with check (auth.uid() = id);
create policy "own save: update" on public.player_saves for update using (auth.uid() = id) with check (auth.uid() = id);

-- Create the profile from the username chosen at sign-up.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username)
  values (new.id, coalesce(nullif(trim(new.raw_user_meta_data ->> 'username'), ''), 'Resident' || substr(new.id::text, 1, 6)));
  insert into public.player_saves (id) values (new.id);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
