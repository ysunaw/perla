-- PERLA Online Workspace Schema for Supabase (Postgres)
-- Paste into Supabase SQL Editor to enable multi-device cloud sync & shareable trips.

create table if not exists public.travel_projects (
  id text primary key,
  workspace_key text not null default 'default',
  owner_id uuid references auth.users(id) on delete cascade,
  name text not null,
  destination text not null,
  places_to_go text not null default '',
  date_mode text not null default 'exact' check (date_mode in ('exact', 'flexible')),
  start_date text not null default '',
  end_date text not null default '',
  flexible_days integer,
  flexible_window text,
  instructions text not null default '',
  accent text not null default 'violet',
  emoji text not null default 'oyster',
  pearls jsonb not null default '[]'::jsonb,
  itinerary jsonb,
  timely_events jsonb,
  recommendations jsonb,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_travel_projects_workspace
  on public.travel_projects (workspace_key, updated_at desc);

create index if not exists idx_travel_projects_owner
  on public.travel_projects (owner_id, updated_at desc);

alter table public.travel_projects enable row level security;

-- Authenticated users can manage their own Travel Folders
create policy "Owners can manage their travel projects"
  on public.travel_projects
  for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- Public read access for shared trips (is_public = true)
create policy "Public can read shared travel projects"
  on public.travel_projects
  for select
  using (is_public = true);
