begin;

-- Phones and tablets with the Arty app, one row per installation, identified by its Expo push token.
-- A device belongs to whoever signed in on it last, so signing in as someone else moves it.
-- Only the server reads and writes this table (service role): RLS is on and there are no policies.
create table public.user_devices (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  user_id uuid not null,
  push_token text not null unique,
  platform text not null check (platform in ('ios', 'android')),
  brand text,
  model text,
  os_version text,
  app_version text,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_devices_org_user_fkey foreign key (org_id, user_id) references public.users (org_id, auth_user_id) on delete cascade
);

create index idx_user_devices_user on public.user_devices (user_id);

create trigger set_user_devices_updated_at
before update on public.user_devices for each row
execute function public.set_updated_at ();

alter table public.user_devices enable row level security;

commit;
