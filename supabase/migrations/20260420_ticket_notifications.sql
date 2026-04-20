alter table public.users
add column if not exists assigned_ticket_notifications boolean not null default true,
add column if not exists supervised_team_notifications jsonb not null default '{}';
