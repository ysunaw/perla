-- perla User Account, Travel Folders & Customized Places Schema for Supabase (PostgreSQL)
-- Paste into Supabase SQL Editor to enable multi-device login + cloud persistence.

-- 1. User profiles (linked to Supabase Auth users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can manage their own profile" on public.profiles;
create policy "Users can manage their own profile"
  on public.profiles
  for all
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- 2. Per-user & Collaborative Travel Folders (with unique share_id for live co-editing)
create table if not exists public.travel_projects (
  id text not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  owner_name text not null default '',
  share_id text unique,
  collaboration_enabled boolean not null default false,
  collaborators jsonb not null default '[]'::jsonb,
  version integer not null default 1,
  last_edited_by text,
  workspace_key text not null default 'default',
  name text not null,
  destination text not null,
  places_to_go text not null default '',
  date_mode text not null default 'exact' check (date_mode in ('exact', 'flexible')),
  start_date text not null default '',
  end_date text not null default '',
  flexible_days integer,
  flexible_window text,
  hotel jsonb,
  instructions text not null default '',
  accent text not null default 'violet',
  emoji text not null default 'oyster',
  pearls jsonb not null default '[]'::jsonb,
  itinerary jsonb,
  timely_events jsonb,
  recommendations jsonb,
  canvas jsonb,
  google_map_url text,
  agent_messages jsonb not null default '[]'::jsonb,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (owner_id, id)
);

create index if not exists idx_travel_projects_owner
  on public.travel_projects (owner_id, updated_at desc);

create index if not exists idx_travel_projects_share_id
  on public.travel_projects (share_id);

-- 2b. Collaborator membership table for multi-user shared journals
create table if not exists public.project_collaborators (
  share_id text not null references public.travel_projects(share_id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null default '',
  role text not null default 'editor' check (role in ('owner', 'editor')),
  joined_at timestamptz not null default now(),
  primary key (share_id, user_id)
);

alter table public.project_collaborators enable row level security;

drop policy if exists "Users can join and view collaborators" on public.project_collaborators;
create policy "Users can join and view collaborators"
  on public.project_collaborators
  for all
  using (auth.uid() is not null)
  with check (auth.uid() = user_id);

alter table public.travel_projects enable row level security;

drop policy if exists "Owners can manage their travel projects" on public.travel_projects;
create policy "Owners and collaborators can manage shared travel projects"
  on public.travel_projects
  for all
  using (
    auth.uid() = owner_id
    or (
      collaboration_enabled = true
      and exists (
        select 1 from public.project_collaborators pc
        where pc.share_id = travel_projects.share_id
          and pc.user_id = auth.uid()
      )
    )
  )
  with check (
    auth.uid() = owner_id
    or (
      collaboration_enabled = true
      and exists (
        select 1 from public.project_collaborators pc
        where pc.share_id = travel_projects.share_id
          and pc.user_id = auth.uid()
      )
    )
  );

drop policy if exists "Public can read shared travel projects" on public.travel_projects;
create policy "Anyone with a share_id can read collaborative travel projects"
  on public.travel_projects
  for select
  using (is_public = true or collaboration_enabled = true);

-- 3. Per-user Customized Places Library (reusable across any trip folder)
create table if not exists public.custom_places (
  id text not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  city text not null default '',
  neighborhood text not null default '',
  category text not null default 'Hidden Gem',
  lat double precision not null,
  lng double precision not null,
  estimated_duration_mins integer not null default 60,
  notes text not null default '',
  source_url text,
  vibe_tags jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (owner_id, id)
);

create index if not exists idx_custom_places_owner
  on public.custom_places (owner_id, updated_at desc);

alter table public.custom_places enable row level security;

drop policy if exists "Owners can manage their custom places" on public.custom_places;
create policy "Owners can manage their custom places"
  on public.custom_places
  for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);
