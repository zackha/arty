begin;

create extension if not exists pgcrypto;

create extension if not exists pg_trgm;

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  logo_path text,
  created_at timestamptz not null default now(),
  inbound_email_token text unique,
  inbound_token_user_id uuid references auth.users (id) on delete set null,
  paddle_customer_id text,
  paddle_subscription_id text unique,
  paddle_subscription_status text,
  paddle_plan text,
  paddle_price_id text,
  paddle_seats integer,
  paddle_next_billed_at timestamptz,
  -- An organization can turn the daily brief off; its ticket content is sent to Anthropic only while it is on.
  ai_brief_enabled boolean not null default true,
  constraint organizations_name_not_blank check (btrim(name) <> ''),
  constraint organizations_logo_path_check check (
    logo_path is null
    or (
      split_part(logo_path, '/', 1) = id::text
      and split_part(logo_path, '/', 2) <> ''
      and split_part(logo_path, '/', 3) = ''
    )
  )
);

create table public.users (
  auth_user_id uuid primary key references auth.users (id) on delete cascade,
  org_id uuid not null references public.organizations (id) on delete cascade,
  email text not null,
  first_name text not null,
  last_name text not null,
  role text not null default 'staff',
  avatar_path text,
  description text,
  last_seen_at timestamptz,
  assigned_ticket_notifications boolean not null default true,
  supervised_team_notifications jsonb not null default '{}',
  mention_notifications boolean not null default true,
  brief_email_notifications boolean not null default true,
  brief_email_sent_on date,
  created_at timestamptz not null default now(),
  deactivated_at timestamptz,
  constraint users_first_name_not_blank check (btrim(first_name) <> ''),
  constraint users_last_name_not_blank check (btrim(last_name) <> ''),
  constraint users_role_check check (
    role = any (array['manager'::text, 'staff'::text])
  ),
  constraint users_avatar_path_check check (
    avatar_path is null
    or (
      split_part(avatar_path, '/', 1) = org_id::text
      and split_part(avatar_path, '/', 2) = auth_user_id::text
      and split_part(avatar_path, '/', 3) <> ''
      and split_part(avatar_path, '/', 4) = ''
    )
  ),
  constraint users_org_auth_unique unique (org_id, auth_user_id)
);

create unique index users_email_lower_unique on public.users (lower(email));

create index idx_users_org_id on public.users (org_id);

create index idx_users_org_last_seen_at on public.users (org_id, last_seen_at desc nulls last);

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  constraint teams_name_not_blank check (btrim(name) <> ''),
  constraint teams_org_id_id_unique unique (org_id, id)
);

create unique index teams_org_default_unique on public.teams (org_id)
where
  (is_default = true);

create table public.team_assignments (
  org_id uuid not null,
  team_id uuid not null,
  user_id uuid not null,
  relation text not null,
  created_at timestamptz not null default now(),
  primary key (team_id, user_id, relation),
  constraint team_assignments_relation_check check (
    relation = any (array['member'::text, 'supervisor'::text])
  ),
  constraint team_assignments_team_fkey foreign key (org_id, team_id) references public.teams (org_id, id) on delete cascade,
  constraint team_assignments_user_fkey foreign key (org_id, user_id) references public.users (org_id, auth_user_id) on delete cascade
);

create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  number bigint not null,
  created_by uuid not null,
  assigned_to uuid not null,
  title text not null,
  description text not null,
  priority text not null default 'medium',
  status text not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tickets_title_not_blank check (btrim(title) <> ''),
  constraint tickets_priority_check check (
    priority = any (
      array[
        'low'::text,
        'medium'::text,
        'high'::text,
        'urgent'::text
      ]
    )
  ),
  constraint tickets_status_check check (
    status = any (
      array[
        'open'::text,
        'in_progress'::text,
        'resolved'::text,
        'closed'::text
      ]
    )
  ),
  constraint tickets_org_created_by_fkey foreign key (org_id, created_by) references public.users (org_id, auth_user_id) on delete restrict,
  constraint tickets_org_assigned_to_fkey foreign key (org_id, assigned_to) references public.users (org_id, auth_user_id) on delete restrict,
  constraint tickets_org_id_id_unique unique (org_id, id),
  constraint tickets_org_number_unique unique (org_id, number)
);

alter table public.tickets replica identity full;

create table public.ticket_comments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  ticket_id uuid not null,
  author_id uuid not null,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  constraint ticket_comments_body_not_blank check (btrim(body) <> ''),
  constraint ticket_comments_ticket_fkey foreign key (org_id, ticket_id) references public.tickets (org_id, id) on delete cascade,
  constraint ticket_comments_author_fkey foreign key (org_id, author_id) references public.users (org_id, auth_user_id) on delete restrict,
  constraint ticket_comments_org_ticket_id_unique unique (org_id, ticket_id, id)
);

create table public.ticket_mentions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  ticket_id uuid not null,
  user_id uuid not null,
  comment_id uuid,
  created_at timestamptz not null default now(),
  constraint ticket_mentions_ticket_fkey foreign key (org_id, ticket_id) references public.tickets (org_id, id) on delete cascade,
  constraint ticket_mentions_user_fkey foreign key (org_id, user_id) references public.users (org_id, auth_user_id) on delete cascade,
  constraint ticket_mentions_comment_fkey foreign key (comment_id) references public.ticket_comments (id) on delete cascade,
  constraint ticket_mentions_unique unique nulls not distinct (ticket_id, user_id, comment_id)
);

-- A person's emoji reaction to a ticket's description (comment_id null) or to one of its comments. The reaction is a
-- key of TICKET_REACTIONS (shared/utils/ticket.ts); the app draws its emoji.
create table public.ticket_reactions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  ticket_id uuid not null,
  comment_id uuid,
  user_id uuid not null,
  reaction text not null,
  created_at timestamptz not null default now(),
  constraint ticket_reactions_reaction_check check (
    reaction = any (
      array[
        'thumbs_up',
        'heart',
        'smile',
        'party',
        'eyes',
        'pray'
      ]
    )
  ),
  constraint ticket_reactions_ticket_fkey foreign key (org_id, ticket_id) references public.tickets (org_id, id) on delete cascade,
  constraint ticket_reactions_comment_fkey foreign key (org_id, ticket_id, comment_id) references public.ticket_comments (org_id, ticket_id, id) on delete cascade,
  constraint ticket_reactions_user_fkey foreign key (org_id, user_id) references public.users (org_id, auth_user_id) on delete cascade,
  constraint ticket_reactions_unique unique nulls not distinct (ticket_id, comment_id, user_id, reaction)
);

-- Lets the realtime DELETE event be filtered by organization; it still carries only the id.
alter table public.ticket_reactions replica identity full;

create table public.ticket_events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  ticket_id uuid not null,
  actor_id uuid not null,
  type text not null,
  payload jsonb,
  created_at timestamptz not null default now(),
  constraint ticket_events_type_check check (
    type = any (
      array[
        'comment'::text,
        'comment_updated'::text,
        'updated'::text,
        'priority_changed'::text,
        'assignee_changed'::text,
        'status_changed'::text
      ]
    )
  ),
  constraint ticket_events_ticket_fkey foreign key (org_id, ticket_id) references public.tickets (org_id, id) on delete cascade,
  constraint ticket_events_actor_fkey foreign key (org_id, actor_id) references public.users (org_id, auth_user_id) on delete restrict
);

create table public.ticket_views (
  org_id uuid not null,
  ticket_id uuid not null,
  user_id uuid not null,
  viewed_at timestamptz not null default now(),
  constraint ticket_views_pkey primary key (ticket_id, user_id),
  constraint ticket_views_org_ticket_fkey foreign key (org_id, ticket_id) references public.tickets (org_id, id) on delete cascade,
  constraint ticket_views_org_user_fkey foreign key (org_id, user_id) references public.users (org_id, auth_user_id) on delete cascade
);

create table public.ticket_attachments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  ticket_id uuid not null,
  uploader_id uuid not null,
  path text not null,
  name text not null,
  size bigint not null,
  mime text,
  created_at timestamptz not null default now(),
  constraint ticket_attachments_path_not_blank check (btrim(path) <> ''),
  constraint ticket_attachments_path_org_prefix_check check (
    path like org_id::text || '/' || ticket_id::text || '/%'
    and split_part(path, '/', 3) <> ''
    and split_part(path, '/', 4) = ''
  ),
  constraint ticket_attachments_name_not_blank check (btrim(name) <> ''),
  constraint ticket_attachments_size_check check (
    size > 0
    and size <= 1048576
  ),
  constraint ticket_attachments_ticket_fkey foreign key (org_id, ticket_id) references public.tickets (org_id, id) on delete cascade,
  constraint ticket_attachments_uploader_fkey foreign key (org_id, uploader_id) references public.users (org_id, auth_user_id) on delete restrict
);

create table public.ticket_comment_attachments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  ticket_id uuid not null,
  comment_id uuid not null,
  uploader_id uuid not null,
  path text not null,
  name text not null,
  size bigint not null,
  mime text,
  created_at timestamptz not null default now(),
  constraint ticket_comment_attachments_path_not_blank check (btrim(path) <> ''),
  constraint ticket_comment_attachments_path_org_prefix_check check (
    path like org_id::text || '/' || ticket_id::text || '/comments/' || comment_id::text || '/%'
    and split_part(path, '/', 5) <> ''
    and split_part(path, '/', 6) = ''
  ),
  constraint ticket_comment_attachments_name_not_blank check (btrim(name) <> ''),
  constraint ticket_comment_attachments_size_check check (
    size > 0
    and size <= 1048576
  ),
  constraint ticket_comment_attachments_comment_fkey foreign key (org_id, ticket_id, comment_id) references public.ticket_comments (org_id, ticket_id, id) on delete cascade,
  constraint ticket_comment_attachments_uploader_fkey foreign key (org_id, uploader_id) references public.users (org_id, auth_user_id) on delete restrict
);

-- What the AI read from each ticket for the daily brief: who moves next, dated items, issues. One row per ticket,
-- shared by everyone who sees the ticket and regenerable at any time. Kept apart from tickets so AI writes don't
-- reach every client through the tickets realtime publication.
create table public.ticket_briefs (
  ticket_id uuid primary key,
  org_id uuid not null,
  brief jsonb,
  model text,
  prompt_version integer,
  -- Newest comment or event the brief has read
  source_at timestamptz,
  -- Last and first change the brief hasn't read yet. The brief:refresh task reads a ticket once it has been quiet
  -- a while, or once it has waited too long while people keep writing.
  stale_at timestamptz,
  stale_since timestamptz,
  claimed_at timestamptz,
  attempts integer not null default 0,
  error text,
  updated_at timestamptz not null default now(),
  constraint ticket_briefs_ticket_fkey foreign key (org_id, ticket_id) references public.tickets (org_id, id) on delete cascade
);

create table public.chat_threads (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  created_by uuid not null,
  title text,
  icon_path text,
  created_at timestamptz not null default now(),
  last_message_at timestamptz,
  last_message_id uuid,
  constraint chat_threads_icon_path_check check (
    icon_path is null
    or (
      split_part(icon_path, '/', 1) = org_id::text
      and split_part(icon_path, '/', 2) = id::text
      and split_part(icon_path, '/', 3) <> ''
      and split_part(icon_path, '/', 4) = ''
    )
  ),
  constraint chat_threads_org_created_by_fkey foreign key (org_id, created_by) references public.users (org_id, auth_user_id) on delete restrict,
  constraint chat_threads_org_id_id_unique unique (org_id, id)
);

create table public.chat_participants (
  org_id uuid not null,
  thread_id uuid not null,
  user_id uuid not null,
  last_read_at timestamptz,
  joined_at timestamptz not null default now(),
  primary key (org_id, thread_id, user_id),
  constraint chat_participants_org_thread_fkey foreign key (org_id, thread_id) references public.chat_threads (org_id, id) on delete cascade,
  constraint chat_participants_org_user_fkey foreign key (org_id, user_id) references public.users (org_id, auth_user_id) on delete cascade
);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  thread_id uuid not null,
  author_id uuid not null,
  body text not null default '',
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  read_by jsonb not null default '[]'::jsonb,
  -- The message this one answers, in the same thread.
  reply_to_id uuid,
  -- A deleted message keeps its place in the thread without what it said: its body and attachments are removed.
  deleted_at timestamptz,
  -- One reaction per person, in the order they were given: [{"user_id": …, "reaction": …}]. set_chat_reaction lists
  -- the reactions there are.
  reactions jsonb not null default '[]'::jsonb,
  constraint chat_messages_org_thread_fkey foreign key (org_id, thread_id) references public.chat_threads (org_id, id) on delete cascade,
  constraint chat_messages_org_author_fkey foreign key (org_id, author_id) references public.users (org_id, auth_user_id) on delete restrict,
  constraint chat_messages_org_thread_id_unique unique (org_id, thread_id, id),
  constraint chat_messages_reply_fkey foreign key (org_id, thread_id, reply_to_id) references public.chat_messages (org_id, thread_id, id) on delete set null (reply_to_id)
);

alter table public.chat_messages replica identity full;

create table public.chat_message_attachments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  thread_id uuid not null,
  message_id uuid not null,
  uploader_id uuid not null,
  path text not null,
  name text not null,
  size bigint not null,
  mime text,
  created_at timestamptz not null default now(),
  constraint chat_message_attachments_path_not_blank check (btrim(path) <> ''),
  constraint chat_message_attachments_path_org_prefix_check check (
    path like org_id::text || '/' || thread_id::text || '/' || message_id::text || '/%'
    and split_part(path, '/', 4) <> ''
    and split_part(path, '/', 5) = ''
  ),
  constraint chat_message_attachments_name_not_blank check (btrim(name) <> ''),
  constraint chat_message_attachments_size_check check (
    size > 0
    and size <= 1048576
  ),
  constraint chat_message_attachments_message_fkey foreign key (org_id, thread_id, message_id) references public.chat_messages (org_id, thread_id, id) on delete cascade,
  constraint chat_message_attachments_thread_fkey foreign key (org_id, thread_id) references public.chat_threads (org_id, id) on delete cascade,
  constraint chat_message_attachments_uploader_fkey foreign key (org_id, uploader_id) references public.users (org_id, auth_user_id) on delete restrict
);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  user_id uuid not null,
  body text not null default '',
  color text not null default '#d6d6d8',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint notes_org_user_fkey foreign key (org_id, user_id) references public.users (org_id, auth_user_id) on delete cascade
);

-- Every device, a phone or a desktop app (macOS, Windows), is known by an id its app keeps for the installation, and
-- belongs to whoever signed in on it last, so signing in as someone else moves it. The Expo push token is only how a
-- phone that allowed notifications is reached: desktop apps have none, and signing out clears it, so the device stays
-- known. Only the server reads the table (service role): RLS is on and there are no policies.
create table public.user_devices (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  user_id uuid not null,
  push_token text unique,
  platform text not null check (
    platform in ('ios', 'android', 'macos', 'windows')
  ),
  brand text,
  model text,
  os_version text,
  app_version text,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  install_id uuid not null unique,
  constraint user_devices_org_user_fkey foreign key (org_id, user_id) references public.users (org_id, auth_user_id) on delete cascade
);

create index idx_tickets_org_updated_at on public.tickets (org_id, updated_at desc);

create index idx_tickets_org_status on public.tickets (org_id, status);

create index idx_tickets_org_priority on public.tickets (org_id, priority);

create index idx_tickets_org_assigned_to on public.tickets (org_id, assigned_to);

create index idx_tickets_title_trgm on public.tickets using gin (title gin_trgm_ops);

create index idx_tickets_description_trgm on public.tickets using gin (description gin_trgm_ops);

create index idx_teams_org_created_at on public.teams (org_id, created_at);

create index idx_team_assignments_org_team on public.team_assignments (org_id, team_id);

create index idx_team_assignments_org_user on public.team_assignments (org_id, user_id);

create index idx_team_assignments_org_relation on public.team_assignments (org_id, relation);

create index idx_ticket_comments_org_ticket_created_at on public.ticket_comments (org_id, ticket_id, created_at);

create index ticket_mentions_ticket_user_idx on public.ticket_mentions (ticket_id, user_id);

create index idx_ticket_events_org_ticket_created_at on public.ticket_events (org_id, ticket_id, created_at);

create index idx_ticket_events_payload_comment_id on public.ticket_events ((payload ->> 'commentId'))
where
  payload ? 'commentId';

create index idx_ticket_attachments_org_ticket_created_at on public.ticket_attachments (org_id, ticket_id, created_at);

create index idx_ticket_comment_attachments_org_ticket_comment_created_at on public.ticket_comment_attachments (org_id, ticket_id, comment_id, created_at);

create index idx_chat_threads_org_last_message_at on public.chat_threads (org_id, last_message_at desc nulls last);

create index idx_chat_participants_org_user_thread on public.chat_participants (org_id, user_id, thread_id);

create index idx_chat_participants_org_thread on public.chat_participants (org_id, thread_id);

create index idx_chat_messages_thread_created_at on public.chat_messages (thread_id, created_at);

create index idx_chat_messages_org_thread_created_at on public.chat_messages (org_id, thread_id, created_at);

-- What chat_messages_reply_fkey looks up when a thread's messages go.
create index idx_chat_messages_reply_to on public.chat_messages (reply_to_id)
where
  reply_to_id is not null;

create index idx_chat_message_attachments_org_thread_message_created_at on public.chat_message_attachments (org_id, thread_id, message_id, created_at);

create index idx_notes_org_user_updated_at on public.notes (org_id, user_id, updated_at desc);

create index idx_user_devices_user on public.user_devices (user_id);

create index idx_ticket_briefs_stale_at on public.ticket_briefs (stale_at)
where
  stale_at is not null;

create or replace function public.set_updated_at () returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.sync_thread_last_message_at () returns trigger language plpgsql
set
  search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update public.chat_threads
    set last_message_at = greatest(coalesce(last_message_at, new.created_at), new.created_at),
        last_message_id = case
          when last_message_at is null or last_message_at <= new.created_at then new.id
          else last_message_id
        end
    where org_id = new.org_id
      and id = new.thread_id;
    return new;
  end if;

  if tg_op = 'DELETE' then
    update public.chat_threads t
    set last_message_at = sub.max_at,
        last_message_id = sub.last_id
    from (
      select max(m.created_at) as max_at,
             (select m2.id
              from public.chat_messages m2
              where m2.org_id = old.org_id and m2.thread_id = old.thread_id
              order by m2.created_at desc
              limit 1) as last_id
      from public.chat_messages m
      where m.org_id = old.org_id
        and m.thread_id = old.thread_id
    ) sub
    where t.org_id = old.org_id
      and t.id = old.thread_id
      and t.last_message_id is not distinct from old.id;
    return old;
  end if;

  return null;
end;
$$;

create trigger set_tickets_updated_at
before update on public.tickets for each row when (
  new.title is distinct from old.title
  or new.description is distinct from old.description
  or new.priority is distinct from old.priority
  or new.status is distinct from old.status
  or new.assigned_to is distinct from old.assigned_to
)
execute function public.set_updated_at ();

create trigger set_ticket_comments_updated_at
before update on public.ticket_comments for each row
execute function public.set_updated_at ();

create trigger set_notes_updated_at
before update on public.notes for each row
execute function public.set_updated_at ();

create trigger set_user_devices_updated_at
before update on public.user_devices for each row
execute function public.set_updated_at ();

create trigger sync_thread_last_message_at
after insert or delete on public.chat_messages for each row
execute function public.sync_thread_last_message_at ();

-- Whatever path a ticket takes, it can only be given to someone still in the organization.
create or replace function public.ensure_ticket_assignee_active () returns trigger language plpgsql security definer
set
  search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.assigned_to = old.assigned_to then
    return new;
  end if;

  if not exists (
    select 1
    from public.users
    where org_id = new.org_id
      and auth_user_id = new.assigned_to
      and deactivated_at is null
  ) then
    raise exception 'Assigned user is not active' using errcode = '23503';
  end if;

  return new;
end;
$$;

create trigger ensure_ticket_assignee_active
before insert or update of assigned_to on public.tickets for each row
execute function public.ensure_ticket_assignee_active ();

-- Queues a ticket when something the AI reads changes: its title, description, status or assignee, or a comment
-- added, edited or deleted. Priority alone doesn't count, nor do closed tickets (reopening one queues it, through
-- its status change) or tickets of an organization with the brief off.
-- tg_argv[0] names the column that holds the ticket id: id on tickets, ticket_id on comments.
create or replace function public.mark_ticket_brief_stale () returns trigger language plpgsql security definer
set
  search_path = public as $$
declare
  r jsonb := to_jsonb(case when tg_op = 'DELETE' then old else new end);
  v_ticket_id uuid := (r ->> tg_argv[0])::uuid;
  v_org_id uuid := (r ->> 'org_id')::uuid;
begin
  -- A comment deleted along with its ticket leaves nothing to queue, and a closed ticket isn't read.
  if not exists (
    select 1
    from public.tickets t
    join public.organizations o on o.id = t.org_id
    where t.id = v_ticket_id
      and t.status <> 'closed'
      and o.ai_brief_enabled
  ) then
    return null;
  end if;
  insert into public.ticket_briefs (ticket_id, org_id, stale_at, stale_since)
  values (v_ticket_id, v_org_id, now(), now())
  on conflict (ticket_id) do update
  set stale_at = now(), stale_since = coalesce(public.ticket_briefs.stale_since, now()), attempts = 0;
  return null;
end;
$$;

create trigger mark_ticket_brief_stale
after insert or update of title,
description,
status,
assigned_to on public.tickets for each row
execute function public.mark_ticket_brief_stale ('id');

create trigger mark_ticket_brief_stale
after insert or update of body or delete on public.ticket_comments for each row
execute function public.mark_ticket_brief_stale ('ticket_id');

-- Queues an organization's open tickets whenever the brief is turned back on.
create or replace function public.queue_org_ticket_briefs (p_org_id uuid) returns void language sql security definer
set
  search_path = public as $$
  insert into public.ticket_briefs (ticket_id, org_id, stale_at, stale_since)
  select id, org_id, now() - interval '2 minutes', now()
  from public.tickets
  where org_id = p_org_id
    and status <> 'closed'
  on conflict (ticket_id) do nothing;
$$;

create or replace function public.queue_ticket_briefs_on_enable () returns trigger language plpgsql security definer
set
  search_path = public as $$
begin
  if new.ai_brief_enabled then
    perform public.queue_org_ticket_briefs(new.id);
  end if;
  return null;
end;
$$;

create trigger queue_ticket_briefs_on_enable
after update of ai_brief_enabled on public.organizations for each row
execute function public.queue_ticket_briefs_on_enable ();

-- Supabase grants ALL on new public tables to anon and authenticated by default; without this the column grants below do nothing.
revoke all on all tables in schema public
from
  anon,
  authenticated;

alter default privileges in schema public
revoke all on tables
from
  anon,
  authenticated;

grant usage on schema public to authenticated;

grant
select
  on public.users to authenticated;

grant
update (
  first_name,
  last_name,
  avatar_path,
  description,
  last_seen_at
) on public.users to authenticated;

grant
select
  on public.ticket_briefs to authenticated;

grant
select
  on public.organizations to authenticated;

grant
select
  on public.teams to authenticated;

grant
select
,
  insert,
  delete on public.team_assignments to authenticated;

grant
select
  (
    id,
    org_id,
    number,
    created_by,
    assigned_to,
    title,
    description,
    priority,
    status,
    created_at,
    updated_at
  ) on public.tickets to authenticated;

grant
select
  on public.ticket_comments to authenticated;

grant
select
  on public.ticket_mentions to authenticated;

grant
select
  on public.ticket_reactions to authenticated;

grant
select
  on public.ticket_events to authenticated;

grant
select
  on public.ticket_attachments to authenticated;

grant
select
  on public.ticket_comment_attachments to authenticated;

grant
select
  on public.chat_threads to authenticated;

grant
select
  on public.chat_participants to authenticated;

grant
select
  on public.chat_messages to authenticated;

grant
select
  on public.chat_message_attachments to authenticated;

grant
select
,
  insert,
update,
delete on public.notes to authenticated;

create or replace function public.get_current_org_id () returns uuid language sql stable security definer
set
  search_path = public as $$
  select u.org_id
  from public.users u
  where u.auth_user_id = auth.uid()
    and u.deactivated_at is null
  limit 1;
$$;

create or replace function public.update_me (
  p_first_name text,
  p_last_name text,
  p_avatar_path text default null,
  p_description text default null
) returns void language sql security definer
set
  search_path = public as $$
  update public.users
  set first_name = p_first_name,
      last_name = p_last_name,
      avatar_path = nullif(btrim(coalesce(p_avatar_path, '')), ''),
      description = p_description
  where auth_user_id = auth.uid();
$$;

create or replace function public.touch_last_seen () returns void language sql security definer
set
  search_path = public as $$
  update public.users
  set last_seen_at = now()
  where auth_user_id = auth.uid();
$$;

create or replace function public.update_notifications (
  p_assigned_ticket_notifications boolean,
  p_supervised_team_notifications jsonb,
  p_mention_notifications boolean,
  p_brief_email_notifications boolean default null
) returns void language sql security definer
set
  search_path = public as $$
  update public.users
  set assigned_ticket_notifications = p_assigned_ticket_notifications,
      supervised_team_notifications = p_supervised_team_notifications,
      mention_notifications = p_mention_notifications,
      brief_email_notifications = coalesce(p_brief_email_notifications, brief_email_notifications)
  where auth_user_id = auth.uid();
$$;

create or replace function public.list_notes () returns table (
  id uuid,
  body text,
  color text,
  updated_at timestamptz
) language sql stable security definer
set
  search_path = public as $$
  select id, body, color, updated_at
  from public.notes
  where org_id = public.get_current_org_id()
    and user_id = auth.uid()
  order by updated_at desc;
$$;

create or replace function public.create_note (p_body text, p_color text default '#d6d6d8') returns table (
  id uuid,
  body text,
  color text,
  updated_at timestamptz
) language plpgsql security definer
set
  search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if nullif(btrim(p_body), '') is null then
    raise exception 'Body is required' using errcode = '23514';
  end if;

  return query
  insert into public.notes (org_id, user_id, body, color)
  values (public.get_current_org_id(), auth.uid(), btrim(p_body), coalesce(nullif(btrim(p_color), ''), '#d6d6d8'))
  returning notes.id, notes.body, notes.color, notes.updated_at;
end;
$$;

create or replace function public.update_note (
  p_id uuid,
  p_body text default null,
  p_color text default null
) returns table (
  id uuid,
  body text,
  color text,
  updated_at timestamptz
) language plpgsql security definer
set
  search_path = public as $$
begin
  return query
  update public.notes
  set
    body = coalesce(btrim(p_body), notes.body),
    color = coalesce(p_color, notes.color)
  where notes.id = p_id
    and notes.org_id = public.get_current_org_id()
    and notes.user_id = auth.uid()
  returning notes.id, notes.body, notes.color, notes.updated_at;

  if not found then
    raise exception 'Note not found' using errcode = '42704';
  end if;
end;
$$;

create or replace function public.delete_note (p_id uuid) returns void language plpgsql security definer
set
  search_path = public as $$
begin
  delete from public.notes
  where id = p_id
    and org_id = public.get_current_org_id()
    and user_id = auth.uid();

  if not found then
    raise exception 'Note not found' using errcode = '42704';
  end if;
end;
$$;

create or replace function public.is_current_user_manager () returns boolean language sql stable security definer
set
  search_path = public as $$
  select exists (
    select 1
    from public.users u
    where u.auth_user_id = auth.uid()
      and u.role = 'manager'
  );
$$;

create or replace function public.update_organization (p_name text, p_logo_path text default null) returns void language plpgsql security definer
set
  search_path = public as $$
begin
  if not public.is_current_user_manager() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  update public.organizations
  set name = p_name,
      logo_path = nullif(btrim(coalesce(p_logo_path, '')), '')
  where id = public.get_current_org_id();
end;
$$;

-- A removed person's session may outlive their membership; their apps sign out on finding they have no profile here.
create or replace function public.get_me () returns table (
  auth_user_id uuid,
  first_name text,
  last_name text,
  email text,
  role text,
  org_id uuid,
  avatar_path text,
  description text,
  last_seen_at timestamptz,
  assigned_ticket_notifications boolean,
  supervised_team_notifications jsonb,
  mention_notifications boolean,
  brief_email_notifications boolean,
  organization jsonb
) language sql stable security definer
set
  search_path = public as $$
  select
    u.auth_user_id,
    u.first_name,
    u.last_name,
    u.email,
    u.role,
    u.org_id,
    u.avatar_path,
    u.description,
    u.last_seen_at,
    u.assigned_ticket_notifications,
    u.supervised_team_notifications,
    u.mention_notifications,
    u.brief_email_notifications,
    case
      when o.id is not null then
        jsonb_build_object(
          'id',
          o.id,
          'name',
          o.name,
          'logo_path',
          o.logo_path,
          'created_at',
          o.created_at,
          'inbound_email_token',
          o.inbound_email_token
        )
    end
  from public.users u
  left join public.organizations o on o.id = u.org_id
  where u.auth_user_id = auth.uid()
    and u.deactivated_at is null;
$$;

create or replace function public.get_workspace () returns table (organization jsonb, users jsonb) language sql stable security definer
set
  search_path = public as $$
  select
    (
      select jsonb_build_object(
        'id', o.id,
        'name', o.name,
        'logo_path', o.logo_path,
        'created_at', o.created_at,
        'inbound_email_token', o.inbound_email_token,
        'paddle_customer_id', o.paddle_customer_id,
        'paddle_subscription_id', o.paddle_subscription_id,
        'paddle_subscription_status', o.paddle_subscription_status,
        'paddle_plan', o.paddle_plan,
        'paddle_seats', o.paddle_seats,
        'paddle_next_billed_at', o.paddle_next_billed_at
      )
      from public.organizations o
      where o.id = public.get_current_org_id()
    ),
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'auth_user_id', u.auth_user_id,
            'first_name', u.first_name,
            'last_name', u.last_name,
            'email', u.email,
            'role', u.role,
            'avatar_path', u.avatar_path,
            'description', u.description,
            'deactivated_at', u.deactivated_at,
            'last_seen_at', u.last_seen_at,
            'created_at', u.created_at
          ) order by u.created_at
        )
        from public.users u
        where u.org_id = public.get_current_org_id()
      ),
      '[]'::jsonb
    );
$$;

-- Removing someone only sets users.deactivated_at and hands over what needs a living owner. Teams, chats and role stay
-- as they were, so supervisors keep seeing past tickets and reactivating simply clears the date again.
create or replace function public.deactivate_org_user (p_user_id uuid, p_reassign_to uuid) returns setof public.tickets language plpgsql security definer
set
  search_path = public as $$
declare
  v_org_id uuid := public.get_current_org_id();
  v_actor_id uuid := auth.uid();
begin
  if v_org_id is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if not public.is_current_user_manager() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  if p_user_id = v_actor_id then
    raise exception 'You cannot remove yourself' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.users
    where org_id = v_org_id
      and auth_user_id = p_user_id
  ) then
    raise exception 'User not found' using errcode = 'P0002';
  end if;

  if p_reassign_to = p_user_id or not exists (
    select 1
    from public.users
    where org_id = v_org_id
      and auth_user_id = p_reassign_to
      and deactivated_at is null
  ) then
    raise exception 'Replacement user not found' using errcode = 'P0002';
  end if;

  update public.organizations
  set inbound_token_user_id = p_reassign_to
  where id = v_org_id
    and inbound_token_user_id = p_user_id;

  -- Only a group's creator can manage it, so each group passes to its longest-standing active member.
  update public.chat_threads t
  set created_by = coalesce(
    (
      select cp.user_id
      from public.chat_participants cp
      join public.users u on u.org_id = cp.org_id and u.auth_user_id = cp.user_id
      where cp.org_id = t.org_id
        and cp.thread_id = t.id
        and cp.user_id <> p_user_id
        and u.deactivated_at is null
      order by cp.joined_at
      limit 1
    ),
    t.created_by
  )
  where t.org_id = v_org_id
    and t.created_by = p_user_id
    and t.title is not null;

  update public.users
  set deactivated_at = coalesce(deactivated_at, now())
  where org_id = v_org_id
    and auth_user_id = p_user_id;

  return query
  with moved as (
    update public.tickets
    set assigned_to = p_reassign_to
    where org_id = v_org_id
      and assigned_to = p_user_id
      and status <> 'closed'
    returning *
  ),
  logged as (
    insert into public.ticket_events (org_id, ticket_id, actor_id, type, payload)
    select v_org_id, moved.id, v_actor_id, 'assignee_changed', jsonb_build_object('from', p_user_id, 'to', p_reassign_to)
    from moved
  )
  select * from moved;
end;
$$;

create or replace function public.reactivate_org_user (p_user_id uuid) returns void language plpgsql security definer
set
  search_path = public as $$
declare
  v_org_id uuid := public.get_current_org_id();
begin
  if v_org_id is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if not public.is_current_user_manager() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  update public.users
  set deactivated_at = null
  where org_id = v_org_id
    and auth_user_id = p_user_id;

  if not found then
    raise exception 'User not found' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.create_ticket_inbound (
  p_token text,
  p_from_email text,
  p_to_email text,
  p_title text,
  p_description text
) returns uuid language plpgsql security definer
set
  search_path = public as $$
declare
  v_org_id uuid;
  v_token_user_id uuid;
  v_from_uid uuid;
  v_to_uid uuid;
  v_creator_uid uuid;
  v_number bigint;
  v_ticket_id uuid;
begin
  select id, inbound_token_user_id
  into v_org_id, v_token_user_id
  from public.organizations
  where inbound_email_token = p_token;

  if v_org_id is null then
    raise exception 'Invalid token' using errcode = '28000';
  end if;

  select auth_user_id into v_to_uid
  from public.users
  where org_id = v_org_id and lower(email) = lower(p_to_email) and deactivated_at is null;

  v_to_uid := coalesce(v_to_uid, v_token_user_id);

  if v_to_uid is null then
    raise exception 'Assignee not found' using errcode = '23503';
  end if;

  select auth_user_id into v_from_uid
  from public.users
  where org_id = v_org_id and lower(email) = lower(p_from_email) and deactivated_at is null;

  v_creator_uid := coalesce(v_from_uid, v_to_uid);

  perform pg_advisory_xact_lock(hashtextextended(v_org_id::text, 0));

  select coalesce(max(t.number), 0) + 1
  into v_number
  from public.tickets t
  where t.org_id = v_org_id;

  insert into public.tickets (
    org_id, number, created_by, assigned_to,
    title, description, priority, status, created_at, updated_at
  ) values (
    v_org_id, v_number, v_creator_uid, v_to_uid,
    btrim(p_title), btrim(p_description), 'medium', 'open', now(), now()
  ) returning id into v_ticket_id;

  return v_ticket_id;
end;
$$;

create or replace function public.list_teams () returns table (
  id uuid,
  name text,
  is_default boolean,
  created_at timestamptz,
  members jsonb,
  supervisors jsonb
) language sql stable security definer
set
  search_path = public as $$
  select
    t.id,
    t.name,
    t.is_default,
    t.created_at,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'auth_user_id', u.auth_user_id,
            'first_name', u.first_name,
            'last_name', u.last_name,
            'email', u.email,
            'role', u.role,
            'avatar_path', u.avatar_path,
            'description', u.description,
            'last_seen_at', u.last_seen_at,
            'created_at', u.created_at
          ) order by u.first_name
        )
        from public.team_assignments ta
        join public.users u on u.auth_user_id = ta.user_id and u.org_id = ta.org_id
        where ta.org_id = public.get_current_org_id()
          and ta.team_id = t.id
          and ta.relation = 'member'
          and u.deactivated_at is null
      ),
      '[]'::jsonb
    ) as members,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'auth_user_id', u.auth_user_id,
            'first_name', u.first_name,
            'last_name', u.last_name,
            'email', u.email,
            'role', u.role,
            'avatar_path', u.avatar_path,
            'description', u.description,
            'last_seen_at', u.last_seen_at,
            'created_at', u.created_at
          ) order by u.first_name
        )
        from public.team_assignments ta
        join public.users u on u.auth_user_id = ta.user_id and u.org_id = ta.org_id
        where ta.org_id = public.get_current_org_id()
          and ta.team_id = t.id
          and ta.relation = 'supervisor'
          and u.deactivated_at is null
      ),
      '[]'::jsonb
    ) as supervisors
  from public.teams t
  where t.org_id = public.get_current_org_id()
  order by t.created_at;
$$;

create or replace function public.create_team (
  p_name text,
  p_supervisor_ids uuid[] default '{}',
  p_member_ids uuid[] default '{}'
) returns uuid language plpgsql security definer
set
  search_path = public as $$
declare
  v_org uuid := public.get_current_org_id();
  v_tid uuid;
  v_all uuid[];
begin
  if v_org is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if not public.is_current_user_manager() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  p_supervisor_ids := array(select distinct unnest(p_supervisor_ids));
  p_member_ids := array(select distinct unnest(p_member_ids));
  v_all := array(select distinct unnest(p_supervisor_ids || p_member_ids));

  if array_length(v_all, 1) > 0 then
    if (
      select count(*)
      from public.users u
      where u.org_id = v_org
        and u.auth_user_id = any (v_all)
    ) <> array_length(v_all, 1) then
      raise exception 'Invalid user selection' using errcode = '22023';
    end if;
  end if;

  insert into public.teams (org_id, name)
  values (v_org, p_name)
  returning id into v_tid;

  if array_length(p_supervisor_ids, 1) > 0 then
    insert into public.team_assignments (org_id, team_id, user_id, relation)
    select v_org, v_tid, user_id, 'supervisor'
    from unnest(p_supervisor_ids) as user_id
    on conflict do nothing;
  end if;

  if array_length(p_member_ids, 1) > 0 then
    insert into public.team_assignments (org_id, team_id, user_id, relation)
    select v_org, v_tid, user_id, 'member'
    from unnest(p_member_ids) as user_id
    on conflict do nothing;
  end if;

  return v_tid;
end;
$$;

create or replace function public.update_team (p_team_id uuid, p_name text) returns void language plpgsql security definer
set
  search_path = public as $$
declare
  v_org uuid := public.get_current_org_id();
begin
  if not public.is_current_user_manager() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.teams t
    where t.org_id = v_org
      and t.id = p_team_id
  ) then
    raise exception 'Team not found' using errcode = 'P0002';
  end if;

  update public.teams
  set name = p_name
  where org_id = v_org
    and id = p_team_id;
end;
$$;

create or replace function public.delete_team (p_team_id uuid) returns void language plpgsql security definer
set
  search_path = public as $$
declare
  v_org uuid := public.get_current_org_id();
begin
  if not public.is_current_user_manager() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.teams t
    where t.org_id = v_org
      and t.id = p_team_id
  ) then
    raise exception 'Team not found' using errcode = 'P0002';
  end if;

  if exists (
    select 1
    from public.teams t
    where t.org_id = v_org
      and t.id = p_team_id
      and t.is_default = true
  ) then
    raise exception 'Cannot delete default team' using errcode = '42501';
  end if;

  delete from public.teams
  where org_id = v_org
    and id = p_team_id;
end;
$$;

create or replace function public.upsert_team_assignment (p_team_id uuid, p_user_id uuid, p_relation text) returns void language plpgsql security definer
set
  search_path = public as $$
declare
  v_org uuid := public.get_current_org_id();
begin
  if not public.is_current_user_manager() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  if p_relation not in ('member', 'supervisor') then
    raise exception 'Invalid relation' using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.teams t
    where t.org_id = v_org
      and t.id = p_team_id
  ) then
    raise exception 'Team not found' using errcode = 'P0002';
  end if;

  if not exists (
    select 1
    from public.users u
    where u.org_id = v_org
      and u.auth_user_id = p_user_id
  ) then
    raise exception 'User not found' using errcode = 'P0002';
  end if;

  -- A person holds one role in a team: the new one replaces the other in the same step
  delete from public.team_assignments
  where org_id = v_org
    and team_id = p_team_id
    and user_id = p_user_id
    and relation <> p_relation;

  insert into public.team_assignments (org_id, team_id, user_id, relation)
  values (v_org, p_team_id, p_user_id, p_relation)
  on conflict do nothing;
end;
$$;

create or replace function public.remove_team_assignment (p_team_id uuid, p_user_id uuid, p_relation text) returns void language plpgsql security definer
set
  search_path = public as $$
declare
  v_org uuid := public.get_current_org_id();
  v_default boolean;
begin
  if not public.is_current_user_manager() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  if p_relation not in ('member', 'supervisor') then
    raise exception 'Invalid relation' using errcode = '22023';
  end if;

  select t.is_default into v_default
  from public.teams t
  where t.org_id = v_org
    and t.id = p_team_id;

  if not found then
    raise exception 'Team not found' using errcode = 'P0002';
  end if;

  -- Everyone stays in the default team; only their role in it changes, through upsert_team_assignment
  if v_default then
    raise exception 'Cannot remove from default team' using errcode = '42501';
  end if;

  delete from public.team_assignments
  where org_id = v_org
    and team_id = p_team_id
    and user_id = p_user_id
    and relation = p_relation;
end;
$$;

create or replace function public.is_thread_participant (
  p_thread_id uuid,
  p_user_id uuid default auth.uid ()
) returns boolean language sql stable security definer
set
  search_path = public as $$
  select exists (
    select 1
    from public.chat_participants cp
    where cp.org_id = public.get_current_org_id()
      and cp.thread_id = p_thread_id
      and cp.user_id = p_user_id
  );
$$;

create or replace function public.create_chat_thread (
  p_participant_ids uuid[],
  p_title text default null
) returns table (thread_id uuid, reused boolean) language plpgsql security definer
set
  search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_org uuid := public.get_current_org_id();
  v_tid uuid;
  v_title text := nullif(btrim(coalesce(p_title, '')), '');
begin
  if v_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if coalesce(array_length(p_participant_ids, 1), 0) < 1 then
    raise exception 'At least one participant required' using errcode = '22023';
  end if;

  if v_title is null and array_length(p_participant_ids, 1) = 1 then
    v_tid := (
      select t.id
      from public.chat_threads t
      where t.org_id = v_org
        and t.title is null
        and exists (
          select 1
          from public.chat_participants cp
          where cp.org_id = v_org
            and cp.thread_id = t.id
            and cp.user_id = v_uid
        )
        and exists (
          select 1
          from public.chat_participants cp
          where cp.org_id = v_org
            and cp.thread_id = t.id
            and cp.user_id = p_participant_ids[1]
        )
        and (
          select count(*)
          from public.chat_participants cp
          where cp.org_id = v_org
            and cp.thread_id = t.id
        ) = 2
      limit 1
    );

    if v_tid is not null then
      return query select v_tid, true;
      return;
    end if;
  end if;

  insert into public.chat_threads (org_id, created_by, title)
  values (v_org, v_uid, v_title)
  returning id into v_tid;

  insert into public.chat_participants (org_id, thread_id, user_id)
  select v_org, v_tid, u.auth_user_id
  from public.users u
  where u.org_id = v_org
    and (u.auth_user_id = v_uid or u.auth_user_id = any (p_participant_ids))
  on conflict do nothing;

  return query select v_tid, false;
end;
$$;

create or replace function public.send_chat_message (
  p_thread_id uuid,
  p_id uuid default null,
  p_body text default '',
  p_attachments jsonb default '[]',
  p_reply_to_id uuid default null
) returns table (
  id uuid,
  author_id uuid,
  body text,
  created_at timestamptz,
  read_by jsonb,
  reply_to_id uuid,
  reactions jsonb
) language plpgsql security definer
set
  search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_org uuid := public.get_current_org_id();
  v_mid uuid := coalesce(p_id, gen_random_uuid());
  v_now timestamptz := now();
begin
  if v_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if not public.is_thread_participant(p_thread_id) then
    raise exception 'Not a participant' using errcode = '42501';
  end if;

  if p_reply_to_id is not null
  and not exists (
    select 1
    from public.chat_messages m
    where m.org_id = v_org
      and m.thread_id = p_thread_id
      and m.id = p_reply_to_id
      and m.deleted_at is null
  ) then
    raise exception 'Message not found' using errcode = 'P0002';
  end if;

  insert into public.chat_messages (id, org_id, thread_id, author_id, body, created_at, reply_to_id)
  values (v_mid, v_org, p_thread_id, v_uid, p_body, v_now, p_reply_to_id);

  if jsonb_array_length(coalesce(p_attachments, '[]')) > 0 then
    insert into public.chat_message_attachments (org_id, thread_id, message_id, uploader_id, path, name, size, mime)
    select
      v_org,
      p_thread_id,
      v_mid,
      v_uid,
      attachment ->> 'path',
      attachment ->> 'name',
      (attachment ->> 'size')::bigint,
      nullif(attachment ->> 'mime', '')
    from jsonb_array_elements(p_attachments) attachment;
  end if;

  update public.chat_threads
  set last_message_at = v_now
  where chat_threads.org_id = v_org
    and chat_threads.id = p_thread_id;

  return query select v_mid, v_uid, p_body, v_now, '[]'::jsonb, p_reply_to_id, '[]'::jsonb;
end;
$$;

create or replace function public.add_chat_participant (p_thread_id uuid, p_user_id uuid) returns void language plpgsql security definer
set
  search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_org uuid := public.get_current_org_id();
begin
  if v_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if not public.is_thread_participant(p_thread_id) then
    raise exception 'Not a participant' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.chat_threads
    where org_id = v_org
      and id = p_thread_id
      and title is not null
  ) then
    raise exception 'Cannot add participant to DM' using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.users
    where org_id = v_org
      and auth_user_id = p_user_id
  ) then
    raise exception 'User not in organization' using errcode = '42501';
  end if;

  insert into public.chat_participants (org_id, thread_id, user_id)
  values (v_org, p_thread_id, p_user_id)
  on conflict do nothing;
end;
$$;

create or replace function public.remove_chat_participant (p_thread_id uuid, p_user_id uuid) returns table (
  thread_deleted boolean,
  icon_path text,
  attachment_paths text[]
) language plpgsql security definer
set
  search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_org uuid := public.get_current_org_id();
  v_remaining int;
  v_icon text;
  v_paths text[];
  v_new_owner uuid;
begin
  if v_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if not public.is_thread_participant(p_thread_id) then
    raise exception 'Not a participant' using errcode = '42501';
  end if;

  if p_user_id <> v_uid then
    if not exists (
      select 1
      from public.chat_threads
      where org_id = v_org
        and id = p_thread_id
        and created_by = v_uid
    ) then
      raise exception 'Forbidden' using errcode = '42501';
    end if;
  end if;

  delete from public.chat_participants
  where org_id = v_org
    and thread_id = p_thread_id
    and user_id = p_user_id;

  v_remaining := (
    select count(*)::int
    from public.chat_participants
    where org_id = v_org
      and thread_id = p_thread_id
  );

  if v_remaining = 0 then
    v_icon := (
      select t.icon_path
      from public.chat_threads t
      where t.org_id = v_org
        and t.id = p_thread_id
    );
    v_paths := (
      select array_agg(a.path)
      from public.chat_message_attachments a
      where a.org_id = v_org
        and a.thread_id = p_thread_id
    );

    delete from public.chat_threads
    where chat_threads.org_id = v_org
      and chat_threads.id = p_thread_id;

    return query select true, v_icon, v_paths;
  end if;

  if exists (
    select 1
    from public.chat_threads
    where org_id = v_org
      and id = p_thread_id
      and created_by = p_user_id
  ) then
    v_new_owner := (
      select cp.user_id
      from public.chat_participants cp
      where cp.org_id = v_org
        and cp.thread_id = p_thread_id
      order by cp.joined_at
      limit 1
    );

    update public.chat_threads
    set created_by = v_new_owner
    where chat_threads.org_id = v_org
      and chat_threads.id = p_thread_id;
  end if;

  return query select false, null::text, null::text[];
end;
$$;

create or replace function public.delete_chat_thread (p_thread_id uuid) returns table (icon_path text, attachment_paths text[]) language plpgsql security definer
set
  search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_org uuid := public.get_current_org_id();
  v_icon text;
  v_paths text[];
begin
  if v_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.chat_threads t
    where t.org_id = v_org
      and t.id = p_thread_id
      and t.created_by = v_uid
  ) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  v_icon := (
    select t.icon_path
    from public.chat_threads t
    where t.org_id = v_org
      and t.id = p_thread_id
  );
  v_paths := (
    select array_agg(a.path)
    from public.chat_message_attachments a
    where a.org_id = v_org
      and a.thread_id = p_thread_id
  );

  delete from public.chat_threads
  where chat_threads.org_id = v_org
    and chat_threads.id = p_thread_id;

  return query select v_icon, v_paths;
end;
$$;

-- The message stays as a mark that one was deleted: what it said, its attachments' rows (their files are the caller's to
-- remove), the reactions it got and what it answered all go.
create or replace function public.delete_chat_message (p_thread_id uuid, p_message_id uuid) returns table (attachment_paths text[]) language plpgsql security definer
set
  search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_org uuid := public.get_current_org_id();
  v_paths text[];
begin
  if v_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if not public.is_thread_participant(p_thread_id) then
    raise exception 'Not a participant' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.chat_messages m
    where m.org_id = v_org
      and m.thread_id = p_thread_id
      and m.id = p_message_id
      and m.author_id = v_uid
  ) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  v_paths := (
    select array_agg(a.path)
    from public.chat_message_attachments a
    where a.org_id = v_org
      and a.thread_id = p_thread_id
      and a.message_id = p_message_id
  );

  delete from public.chat_message_attachments a
  where a.org_id = v_org
    and a.thread_id = p_thread_id
    and a.message_id = p_message_id;

  update public.chat_messages m
  set body = '',
      deleted_at = now(),
      edited_at = null,
      reply_to_id = null,
      reactions = '[]'::jsonb
  where m.org_id = v_org
    and m.thread_id = p_thread_id
    and m.id = p_message_id
    and m.deleted_at is null;

  return query select v_paths;
end;
$$;

create or replace function public.update_chat_message (p_thread_id uuid, p_message_id uuid, p_body text) returns table (
  id uuid,
  author_id uuid,
  body text,
  created_at timestamptz,
  edited_at timestamptz,
  read_by jsonb
) language plpgsql security definer
set
  search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_org uuid := public.get_current_org_id();
begin
  if v_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if not public.is_thread_participant(p_thread_id) then
    raise exception 'Not a participant' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.chat_messages m
    where m.org_id = v_org
      and m.thread_id = p_thread_id
      and m.id = p_message_id
      and m.author_id = v_uid
      and m.deleted_at is null
  ) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  return query
  update public.chat_messages m
  set body = p_body,
      edited_at = now()
  where m.org_id = v_org
    and m.thread_id = p_thread_id
    and m.id = p_message_id
  returning m.id, m.author_id, m.body, m.created_at, m.edited_at, m.read_by;
end;
$$;

-- Gives a message one's reaction, in place of the one given before; null takes it back.
create or replace function public.set_chat_reaction (
  p_thread_id uuid,
  p_message_id uuid,
  p_reaction text default null
) returns void language plpgsql security definer
set
  search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_org uuid := public.get_current_org_id();
begin
  if v_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if not public.is_thread_participant(p_thread_id) then
    raise exception 'Not a participant' using errcode = '42501';
  end if;

  if p_reaction is not null
  and p_reaction not in ('thumbs_up', 'heart', 'smile', 'party', 'eyes', 'pray') then
    raise exception 'Invalid reaction' using errcode = '22023';
  end if;

  update public.chat_messages m
  set reactions = coalesce(
        (
          select jsonb_agg(given.entry order by given.place)
          from jsonb_array_elements(m.reactions) with ordinality as given (entry, place)
          where given.entry ->> 'user_id' <> v_uid::text
        ),
        '[]'::jsonb
      ) || case
        when p_reaction is null then '[]'::jsonb
        else jsonb_build_array(jsonb_build_object('user_id', v_uid, 'reaction', p_reaction))
      end
  where m.org_id = v_org
    and m.thread_id = p_thread_id
    and m.id = p_message_id
    and m.deleted_at is null;

  if not found then
    raise exception 'Message not found' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.mark_chat_thread_read (p_thread_id uuid) returns void language plpgsql security definer
set
  search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_org_id uuid := public.get_current_org_id();
  v_now timestamptz := now();
  v_last_read timestamptz;
begin
  if v_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org_id is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if not public.is_thread_participant(p_thread_id) then
    raise exception 'Not a participant' using errcode = '42501';
  end if;

  -- Capture old last_read_at before bumping it so we can filter out already-read messages.
  select last_read_at into v_last_read
  from public.chat_participants
  where org_id = v_org_id
    and thread_id = p_thread_id
    and user_id = v_uid;

  update public.chat_participants
  set last_read_at = v_now
  where org_id = v_org_id
    and thread_id = p_thread_id
    and user_id = v_uid;

  update public.chat_messages
  set read_by = read_by || jsonb_build_array(jsonb_build_object('user_id', v_uid, 'read_at', v_now))
  where org_id = v_org_id
    and thread_id = p_thread_id
    and author_id <> v_uid
    and created_at > coalesce(v_last_read, '-infinity'::timestamptz)
    and not (read_by @> jsonb_build_array(jsonb_build_object('user_id', v_uid)));
end;
$$;

create or replace function public.list_threads () returns table (
  id uuid,
  created_by uuid,
  title text,
  icon_path text,
  last_message_at timestamptz,
  created_at timestamptz,
  display_title text,
  unread_count integer,
  last_message_body text,
  participant_user_ids uuid[]
) language sql stable security definer
set
  search_path = public as $$
  with my_threads as (
    select cp.org_id, cp.thread_id, cp.last_read_at
    from public.chat_participants cp
    where cp.org_id = public.get_current_org_id()
      and cp.user_id = auth.uid()
  ),
  participants as (
    select
      cp.org_id,
      cp.thread_id,
      coalesce(array_agg(cp.user_id order by cp.joined_at) filter (where cp.user_id <> auth.uid()), '{}'::uuid[]) as participant_user_ids,
      coalesce(
        array_agg(coalesce(nullif(btrim(concat_ws(' ', u.first_name, u.last_name)), ''), 'Birisi') order by cp.joined_at)
          filter (where cp.user_id <> auth.uid()),
        '{}'::text[]
      ) as participant_names
    from public.chat_participants cp
    join my_threads mt on mt.org_id = cp.org_id and mt.thread_id = cp.thread_id
    join public.users u on u.org_id = cp.org_id and u.auth_user_id = cp.user_id
    group by cp.org_id, cp.thread_id
  )
  select
    t.id,
    t.created_by,
    t.title,
    t.icon_path,
    t.last_message_at,
    t.created_at,
    case
      when nullif(btrim(t.title), '') is not null then btrim(t.title)
      when coalesce(array_length(p.participant_names, 1), 0) = 1 then coalesce(p.participant_names[1], 'DM')
      when coalesce(array_length(p.participant_names, 1), 0) > 1 then array_to_string(p.participant_names[1:3], ', ')
      else 'Sohbet'
    end as display_title,
    coalesce((
      select count(*)::integer
      from public.chat_messages m
      where m.org_id = t.org_id
        and m.thread_id = t.id
        and m.author_id <> auth.uid()
        and m.created_at > coalesce(mt.last_read_at, '-infinity'::timestamptz)
    ), 0) as unread_count,
    coalesce(
      case
        when lm.id is null then ''
        when lm.deleted_at is not null then 'Bu mesaj silindi'
        when btrim(coalesce(lm.body, '')) <> '' then btrim(lm.body)
        when la.message_id is not null then 'Ekli mesaj'
        else ''
      end,
      ''
    ) as last_message_body,
    coalesce(p.participant_user_ids, '{}'::uuid[]) as participant_user_ids
  from my_threads mt
  join public.chat_threads t on t.org_id = mt.org_id and t.id = mt.thread_id
  left join participants p on p.org_id = t.org_id and p.thread_id = t.id
  left join public.chat_messages lm on lm.id = t.last_message_id
  left join lateral (
    select a.message_id
    from public.chat_message_attachments a
    where a.org_id = t.org_id
      and a.thread_id = t.id
      and a.message_id = t.last_message_id
    limit 1
  ) la on true
  order by coalesce(t.last_message_at, t.created_at) desc;
$$;

create or replace function public.list_chat_messages (p_thread_id uuid) returns table (
  id uuid,
  author_id uuid,
  body text,
  created_at timestamptz,
  edited_at timestamptz,
  read_by jsonb,
  reply_to_id uuid,
  deleted_at timestamptz,
  reactions jsonb,
  attachments jsonb
) language plpgsql security definer
set
  search_path = public as $$
declare
  v_org uuid := public.get_current_org_id();
begin
  if auth.uid() is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if not public.is_thread_participant(p_thread_id) then
    raise exception 'Not a participant' using errcode = '42501';
  end if;

  return query
  select
    m.id,
    m.author_id,
    m.body,
    m.created_at,
    m.edited_at,
    m.read_by::jsonb,
    m.reply_to_id,
    m.deleted_at,
    m.reactions,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', a.id,
            'path', a.path,
            'name', a.name,
            'size', a.size,
            'mime', a.mime
          ) order by a.created_at
        )
        from public.chat_message_attachments a
        where a.org_id = v_org
          and a.thread_id = p_thread_id
          and a.message_id = m.id
      ),
      '[]'::jsonb
    ) as attachments
  from public.chat_messages m
  where m.org_id = v_org
    and m.thread_id = p_thread_id
  order by m.created_at;
end;
$$;

create or replace function public.create_ticket (
  p_assigned_to uuid,
  p_title text,
  p_description text,
  p_priority text default 'medium'
) returns table (
  id uuid,
  number bigint,
  title text,
  priority text,
  status text,
  assigned_to uuid,
  description text
) language plpgsql security definer
set
  search_path = public as $$
declare
  v_auth_uid uuid := auth.uid();
  v_org_id uuid := public.get_current_org_id();
  v_number bigint;
begin
  if v_auth_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org_id is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if nullif(btrim(p_title), '') is null then
    raise exception 'Title is required' using errcode = '23514';
  end if;

  if nullif(btrim(p_description), '') is null then
    raise exception 'Description is required' using errcode = '23514';
  end if;

  if not exists (
    select 1
    from public.users u
    where u.org_id = v_org_id
      and u.auth_user_id = p_assigned_to
  ) then
    raise exception 'Assigned user not in your organization' using errcode = '23503';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_org_id::text, 0));

  select coalesce(max(t.number), 0) + 1
  into v_number
  from public.tickets t
  where t.org_id = v_org_id;

  return query
  insert into public.tickets (
    org_id,
    number,
    created_by,
    assigned_to,
    title,
    description,
    priority,
    status,
    created_at,
    updated_at
  )
  values (
    v_org_id,
    v_number,
    v_auth_uid,
    p_assigned_to,
    btrim(p_title),
    btrim(p_description),
    p_priority,
    'open',
    now(),
    now()
  )
  returning tickets.id, tickets.number, tickets.title, tickets.priority, tickets.status, tickets.assigned_to, tickets.description;
end;
$$;

-- A ticket's latest comment or event, when the signed-in person last opened it, and whether it is unread to them:
-- someone else's ticket never opened, or someone else acted on it since the last visit. For list_tickets alone.
-- No search_path setting, unlike the others: Postgres never inlines a function that sets one, and list_tickets runs this
-- for every row it returns. Every name in it is schema-qualified, it is not security definer and only its owner may run
-- it, so the advisor's mutable search_path warning about it points at nothing. The person and organization are read
-- once per call, as in list_tickets.
create or replace function public.ticket_activity (p_ticket_id uuid, p_created_by uuid) returns table (
  last_event jsonb,
  my_viewed_at timestamptz,
  is_unread boolean
) language sql stable as $$
  select
    le.last_event,
    tv.viewed_at,
    (tv.viewed_at is null and p_created_by is distinct from (select auth.uid()))
    or (
      le.created_at is not null
      and le.actor_id is distinct from (select auth.uid())
      and (tv.viewed_at is null or le.created_at > tv.viewed_at)
    )
  from (
    select (
      select v.viewed_at
      from public.ticket_views v
      where v.ticket_id = p_ticket_id
        and v.user_id = (select auth.uid())
    ) as viewed_at
  ) tv
  left join lateral (
    select
      jsonb_build_object(
        'type', combined.type,
        'actor_id', combined.actor_id,
        'payload', combined.payload,
        'preview', combined.preview,
        'created_at', combined.created_at
      ) as last_event,
      combined.actor_id,
      combined.created_at
    from (
      select
        'comment'::text as type,
        c.author_id as actor_id,
        null::jsonb as payload,
        left(c.body, 100) as preview,
        c.created_at
      from public.ticket_comments c
      where c.ticket_id = p_ticket_id
        and c.org_id = (select public.get_current_org_id())
      union all
      select
        ev.type,
        ev.actor_id,
        ev.payload,
        null::text as preview,
        ev.created_at
      from public.ticket_events ev
      where ev.ticket_id = p_ticket_id
        and ev.org_id = (select public.get_current_org_id())
    ) combined
    order by combined.created_at desc
    limit 1
  ) le on true;
$$;

create or replace function public.list_tickets (
  p_search text default null,
  p_number bigint default null,
  p_statuses text[] default null,
  p_priorities text[] default null,
  p_creator_ids uuid[] default null,
  p_assignee_ids uuid[] default null,
  p_team_ids uuid[] default null,
  p_unread boolean default false,
  -- Tickets opened in the unread view, which stay in it until the person changes the view
  p_keep_ids uuid[] default null,
  -- Closed tickets come a page at a time: at most this many (null: all of them), after this one in the list's order
  p_closed_limit int default null,
  p_closed_after_updated_at timestamptz default null,
  p_closed_after_id uuid default null
) returns table (
  id uuid,
  number int,
  title text,
  description text,
  priority text,
  status text,
  created_at timestamptz,
  updated_at timestamptz,
  created_by uuid,
  assigned_to uuid,
  created_by_user jsonb,
  assigned_to_user jsonb,
  sort_group int,
  last_event jsonb,
  my_viewed_at timestamptz,
  is_unread boolean,
  -- How many tickets the row's group holds in all, paged or not
  group_total int
) language sql stable security definer
set
  search_path = public as $$
  -- The person and organization each read once per call, not once per row: (select ...) makes them an init plan, and
  -- Supabase's auth.uid() parses the request's JWT claims every time it runs
  with listed as (
  select
    t.id,
    t.number::int,
    t.title,
    t.description,
    t.priority,
    t.status,
    t.created_at,
    t.updated_at,
    t.created_by,
    t.assigned_to,
    jsonb_build_object(
      'auth_user_id', cu.auth_user_id,
      'first_name', cu.first_name,
      'last_name', cu.last_name,
      'email', cu.email,
      'role', cu.role,
      'avatar_path', cu.avatar_path
    ) as created_by_user,
    jsonb_build_object(
      'auth_user_id', au.auth_user_id,
      'first_name', au.first_name,
      'last_name', au.last_name,
      'email', au.email,
      'role', au.role,
      'avatar_path', au.avatar_path
    ) as assigned_to_user,
    case
      when t.created_by = (select auth.uid()) and t.status = 'resolved'                                                        then 1
      when t.assigned_to = (select auth.uid()) and t.created_by != (select auth.uid()) and t.status = 'open'                   then 2
      when t.created_by != (select auth.uid()) and t.assigned_to != (select auth.uid())
           and t.status != 'closed' and mc.is_mentioned                                                                        then 3
      when t.assigned_to = (select auth.uid()) and t.created_by != (select auth.uid()) and t.status = 'in_progress'            then 4
      when (t.created_by = (select auth.uid()) or t.assigned_to = (select auth.uid())) and t.status in ('open', 'in_progress') then 5
      when t.assigned_to = (select auth.uid()) and t.status = 'resolved'                                                       then 6
      when t.status = 'closed'                                                                                                 then 8
      else 7
    end as sort_group
  from public.tickets t
  left join public.users cu on cu.org_id = (select public.get_current_org_id()) and cu.auth_user_id = t.created_by
  left join public.users au on au.org_id = (select public.get_current_org_id()) and au.auth_user_id = t.assigned_to
  left join lateral (
    select exists (
      select 1
      from public.ticket_mentions m
      where m.ticket_id = t.id
        and m.user_id = (select auth.uid())
        and m.org_id = (select public.get_current_org_id())
    ) as is_mentioned
  ) mc on true
  where t.org_id = (select public.get_current_org_id())
    and (
      t.created_by = (select auth.uid())
      or t.assigned_to = (select auth.uid())
      or mc.is_mentioned
      or exists (
        select 1
        from public.team_assignments supervisor
        join public.team_assignments member
          on member.org_id = supervisor.org_id
          and member.team_id = supervisor.team_id
          and member.user_id in (t.created_by, t.assigned_to)
        where supervisor.org_id = (select public.get_current_org_id())
          and supervisor.user_id = (select auth.uid())
          and supervisor.relation = 'supervisor'
      )
    )
    and (p_statuses is null or t.status = any(p_statuses))
    and (p_statuses is not null or p_search is not null or p_number is not null or t.status != 'closed')
    and (p_priorities is null or t.priority = any(p_priorities))
    and (p_creator_ids is null or t.created_by = any(p_creator_ids))
    and (p_assignee_ids is null or t.assigned_to = any(p_assignee_ids))
    and (
      p_team_ids is null
      or exists (
        select 1
        from public.team_assignments ta
        where ta.team_id = any(p_team_ids)
          and ta.user_id = t.assigned_to
          and ta.org_id = (select public.get_current_org_id())
      )
    )
    -- The unread view chooses by each ticket's activity; case, so no other view reads it here
    and case
      when p_unread is not true then true
      else t.id = any(p_keep_ids) or (select a.is_unread from public.ticket_activity(t.id, t.created_by) a)
    end
    and (p_number is null or t.number = p_number)
    and (
      p_search is null
      or t.number::text = p_search
      or t.title ilike '%' || p_search || '%'
      or coalesce(t.description, '') ilike '%' || p_search || '%'
      or coalesce(cu.first_name || ' ' || cu.last_name, '') ilike '%' || p_search || '%'
      or coalesce(cu.email, '') ilike '%' || p_search || '%'
      or coalesce(au.first_name || ' ' || au.last_name, '') ilike '%' || p_search || '%'
      or coalesce(au.email, '') ilike '%' || p_search || '%'
    )
  ),
  counted as (
    select l.*, count(*) over (partition by l.sort_group)::int as group_total
    from listed l
  ),
  paged as (
    select c.*, row_number() over (partition by c.sort_group order by c.updated_at desc, c.id desc) as page_row
    from counted c
    where c.status <> 'closed'
      or p_closed_after_id is null
      or (c.updated_at, c.id) < (p_closed_after_updated_at, p_closed_after_id)
  )
  select
    p.id,
    p.number,
    p.title,
    p.description,
    p.priority,
    p.status,
    p.created_at,
    p.updated_at,
    p.created_by,
    p.assigned_to,
    p.created_by_user,
    p.assigned_to_user,
    p.sort_group,
    a.last_event,
    a.my_viewed_at,
    a.is_unread,
    p.group_total
  -- Activity is read for the returned rows alone, once the page is cut
  from paged p
  cross join lateral public.ticket_activity(p.id, p.created_by) a
  where p.status <> 'closed'
    or p_closed_limit is null
    or p.page_row <= p_closed_limit
  order by p.sort_group asc, p.updated_at desc, p.id desc;
$$;

create or replace function public.get_ticket (p_ticket_id uuid) returns table (
  id uuid,
  number bigint,
  title text,
  description text,
  priority text,
  status text,
  created_at timestamptz,
  updated_at timestamptz,
  created_by uuid,
  assigned_to uuid,
  attachments jsonb,
  comment_attachments jsonb,
  comments jsonb,
  events jsonb,
  views jsonb,
  reactions jsonb
) language plpgsql security definer
set
  search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_org uuid := public.get_current_org_id();
begin
  if v_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if not public.can_access_ticket(p_ticket_id) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  insert into public.ticket_views (org_id, ticket_id, user_id, viewed_at)
  values (v_org, p_ticket_id, v_uid, now())
  on conflict (ticket_id, user_id) do update set viewed_at = now();

  return query
  select
    t.id,
    t.number,
    t.title,
    t.description,
    t.priority,
    t.status,
    t.created_at,
    t.updated_at,
    t.created_by,
    t.assigned_to,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', a.id,
            'path', a.path,
            'name', a.name,
            'size', a.size,
            'mime', a.mime,
            'created_at', a.created_at,
            'uploader_id', a.uploader_id
          ) order by a.created_at
        )
        from public.ticket_attachments a
        where a.org_id = v_org
          and a.ticket_id = p_ticket_id
      ),
      '[]'::jsonb
    ) as attachments,
    coalesce(
      (
        select jsonb_object_agg(
          ca.comment_id::text,
          (
            select jsonb_agg(
              jsonb_build_object(
                'id', ca2.id,
                'path', ca2.path,
                'name', ca2.name,
                'size', ca2.size,
                'mime', ca2.mime,
                'created_at', ca2.created_at,
                'uploader_id', ca2.uploader_id
              ) order by ca2.created_at
            )
            from public.ticket_comment_attachments ca2
            where ca2.org_id = v_org
              and ca2.ticket_id = p_ticket_id
              and ca2.comment_id = ca.comment_id
          )
        )
        from (
          select distinct comment_id
          from public.ticket_comment_attachments
          where org_id = v_org
            and ticket_id = p_ticket_id
        ) ca
      ),
      '{}'::jsonb
    ) as comment_attachments,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', c.id,
            'type', 'comment',
            'actor_id', c.author_id,
            'created_at', c.created_at,
            'updated_at', c.updated_at,
            'data', jsonb_build_object('commentId', c.id, 'message', c.body)
          ) order by c.created_at
        )
        from public.ticket_comments c
        where c.org_id = v_org
          and c.ticket_id = p_ticket_id
      ),
      '[]'::jsonb
    ) as comments,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', ev.id,
            'type', ev.type,
            'actor_id', ev.actor_id,
            'created_at', ev.created_at,
            'data', coalesce(ev.payload, '{}'::jsonb)
          ) order by ev.created_at
        )
        from public.ticket_events ev
        where ev.org_id = v_org
          and ev.ticket_id = p_ticket_id
          and ev.type <> 'comment'
      ),
      '[]'::jsonb
    ) as events,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'user_id', tv.user_id,
            'viewed_at', tv.viewed_at
          ) order by tv.viewed_at
        )
        from public.ticket_views tv
        where tv.org_id = v_org
          and tv.ticket_id = p_ticket_id
      ),
      '[]'::jsonb
    ) as views,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', r.id,
            'comment_id', r.comment_id,
            'user_id', r.user_id,
            'reaction', r.reaction
          ) order by r.created_at
        )
        from public.ticket_reactions r
        where r.org_id = v_org
          and r.ticket_id = p_ticket_id
      ),
      '[]'::jsonb
    ) as reactions
  from public.tickets t
  where t.org_id = v_org
    and t.id = p_ticket_id;
end;
$$;

create or replace function public.can_access_ticket (p_ticket_id uuid) returns boolean language sql stable security definer
set
  search_path = public as $$
  select exists (
    select 1
    from public.tickets t
    where t.org_id = public.get_current_org_id()
      and t.id = p_ticket_id
      and (
        t.created_by = auth.uid()
        or t.assigned_to = auth.uid()
        or exists (
          select 1
          from public.team_assignments supervisor
          join public.team_assignments member on member.org_id = supervisor.org_id
            and member.team_id = supervisor.team_id
            and member.user_id in (t.created_by, t.assigned_to)
          where supervisor.org_id = public.get_current_org_id()
            and supervisor.user_id = auth.uid()
            and supervisor.relation = 'supervisor'
        )
        or exists (
          select 1
          from public.ticket_mentions m
          where m.ticket_id = p_ticket_id
            and m.user_id = auth.uid()
            and m.org_id = public.get_current_org_id()
        )
      )
  );
$$;

create or replace function public.update_ticket (
  p_ticket_id uuid,
  p_title text default null,
  p_description text default null,
  p_priority text default null,
  p_status text default null,
  p_assigned_to uuid default null
) returns table (
  ticket_number bigint,
  old_title text,
  old_description text,
  old_priority text,
  old_status text,
  old_assigned_to uuid,
  created_by uuid,
  event_types text[]
) language plpgsql security definer
set
  search_path = public as $$
declare
  v_auth_uid uuid := auth.uid();
  v_org_id uuid := public.get_current_org_id();
  v_old record;
  v_now timestamptz := now();
  v_ev text[] := '{}';
  v_upd jsonb := '{}'::jsonb;
begin
  if v_auth_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org_id is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.tickets t
    where t.org_id = v_org_id
      and t.id = p_ticket_id
  ) then
    raise exception 'Ticket not found' using errcode = 'P0002';
  end if;

  if not public.can_access_ticket(p_ticket_id) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  select t.number, t.title, t.description, t.priority, t.status, t.assigned_to, t.created_by
  into v_old
  from public.tickets t
  where t.org_id = v_org_id
    and t.id = p_ticket_id;

  if p_assigned_to is not null and not exists (
    select 1
    from public.users u
    where u.org_id = v_org_id
      and u.auth_user_id = p_assigned_to
  ) then
    raise exception 'Assigned user not in your organization' using errcode = '23503';
  end if;

  update public.tickets
  set
    title = coalesce(p_title, title),
    description = coalesce(p_description, description),
    priority = coalesce(p_priority, priority),
    status = coalesce(p_status, status),
    assigned_to = coalesce(p_assigned_to, assigned_to),
    updated_at = v_now
  where org_id = v_org_id
    and id = p_ticket_id;

  if p_priority is not null and p_priority <> v_old.priority then
    v_ev := v_ev || 'priority_changed'::text;
    insert into public.ticket_events (org_id, ticket_id, actor_id, type, payload, created_at)
    values (v_org_id, p_ticket_id, v_auth_uid, 'priority_changed', jsonb_build_object('from', v_old.priority, 'to', p_priority), v_now);
  end if;

  if p_status is not null and p_status <> v_old.status then
    v_ev := v_ev || 'status_changed'::text;
    insert into public.ticket_events (org_id, ticket_id, actor_id, type, payload, created_at)
    values (v_org_id, p_ticket_id, v_auth_uid, 'status_changed', jsonb_build_object('from', v_old.status, 'to', p_status), v_now);
  end if;

  if p_assigned_to is not null and p_assigned_to <> v_old.assigned_to then
    v_ev := v_ev || 'assignee_changed'::text;
    insert into public.ticket_events (org_id, ticket_id, actor_id, type, payload, created_at)
    values (v_org_id, p_ticket_id, v_auth_uid, 'assignee_changed', jsonb_build_object('from', v_old.assigned_to, 'to', p_assigned_to), v_now);
  end if;

  if p_title is not null and p_title <> v_old.title then
    v_upd := v_upd || jsonb_build_object('title', jsonb_build_object('from', v_old.title, 'to', p_title));
  end if;

  if p_description is not null and p_description <> v_old.description then
    v_upd := v_upd || jsonb_build_object('description', jsonb_build_object('from', v_old.description));
  end if;

  if v_upd <> '{}'::jsonb then
    v_ev := v_ev || 'updated'::text;
    insert into public.ticket_events (org_id, ticket_id, actor_id, type, payload, created_at)
    values (v_org_id, p_ticket_id, v_auth_uid, 'updated', v_upd, v_now);
  end if;

  return query
  select v_old.number, v_old.title, v_old.description, v_old.priority, v_old.status, v_old.assigned_to, v_old.created_by, v_ev;
end;
$$;

create or replace function public.create_ticket_comment (p_ticket_id uuid, p_body text) returns uuid language plpgsql security definer
set
  search_path = public as $$
declare
  v_auth_uid uuid := auth.uid();
  v_org_id uuid := public.get_current_org_id();
  v_comment_id uuid;
begin
  if v_auth_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org_id is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if nullif(btrim(p_body), '') is null then
    raise exception 'Comment body is required' using errcode = '23514';
  end if;

  if not exists (
    select 1
    from public.tickets t
    where t.org_id = v_org_id
      and t.id = p_ticket_id
  ) then
    raise exception 'Ticket not found' using errcode = 'P0002';
  end if;

  if not public.can_access_ticket(p_ticket_id) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  insert into public.ticket_comments (org_id, ticket_id, author_id, body)
  values (v_org_id, p_ticket_id, v_auth_uid, btrim(p_body))
  returning id into v_comment_id;

  update public.tickets
  set updated_at = now()
  where org_id = v_org_id
    and id = p_ticket_id;

  return v_comment_id;
end;
$$;

create or replace function public.delete_ticket_comment (p_ticket_id uuid, p_comment_id uuid) returns table (storage_path text) language plpgsql security definer
set
  search_path = public as $$
declare
  v_auth_uid uuid := auth.uid();
  v_org_id uuid := public.get_current_org_id();
  v_now timestamptz := now();
begin
  if v_auth_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org_id is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.tickets t
    where t.org_id = v_org_id
      and t.id = p_ticket_id
  ) then
    raise exception 'Ticket not found' using errcode = 'P0002';
  end if;

  if not public.can_access_ticket(p_ticket_id) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.ticket_comments c
    where c.org_id = v_org_id
      and c.ticket_id = p_ticket_id
      and c.id = p_comment_id
  ) then
    raise exception 'Comment not found' using errcode = 'P0002';
  end if;

  return query
  select ca.path
  from public.ticket_comment_attachments ca
  where ca.org_id = v_org_id
    and ca.ticket_id = p_ticket_id
    and ca.comment_id = p_comment_id;

  delete from public.ticket_comments
  where org_id = v_org_id
    and ticket_id = p_ticket_id
    and id = p_comment_id;

  delete from public.ticket_events
  where org_id = v_org_id
    and ticket_id = p_ticket_id
    and type = 'comment_updated'
    and payload ->> 'commentId' = p_comment_id::text;

  update public.tickets
  set updated_at = v_now
  where org_id = v_org_id
    and id = p_ticket_id;
end;
$$;

-- Gives (p_on) or takes back the caller's reaction. It sets the reaction rather than flipping it, so a repeated request
-- changes nothing. The ticket's updated_at stays: a reaction neither marks the ticket unread nor moves it in the list.
create or replace function public.set_ticket_reaction (
  p_ticket_id uuid,
  p_reaction text,
  p_on boolean,
  p_comment_id uuid default null
) returns void language plpgsql security definer
set
  search_path = public as $$
declare
  v_auth_uid uuid := auth.uid();
  v_org_id uuid := public.get_current_org_id();
begin
  if v_auth_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org_id is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.tickets t
    where t.org_id = v_org_id
      and t.id = p_ticket_id
  ) then
    raise exception 'Ticket not found' using errcode = 'P0002';
  end if;

  if not public.can_access_ticket(p_ticket_id) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  if p_comment_id is not null
  and not exists (
    select 1
    from public.ticket_comments c
    where c.org_id = v_org_id
      and c.ticket_id = p_ticket_id
      and c.id = p_comment_id
  ) then
    raise exception 'Comment not found' using errcode = 'P0002';
  end if;

  if p_on then
    insert into public.ticket_reactions (org_id, ticket_id, comment_id, user_id, reaction)
    values (v_org_id, p_ticket_id, p_comment_id, v_auth_uid, p_reaction)
    on conflict on constraint ticket_reactions_unique do nothing;
  else
    delete from public.ticket_reactions
    where org_id = v_org_id
      and ticket_id = p_ticket_id
      and comment_id is not distinct from p_comment_id
      and user_id = v_auth_uid
      and reaction = p_reaction;
  end if;
end;
$$;

create or replace function public.delete_ticket (p_ticket_id uuid) returns table (storage_path text) language plpgsql security definer
set
  search_path = public as $$
declare
  v_auth_uid uuid := auth.uid();
  v_org_id uuid := public.get_current_org_id();
begin
  if v_auth_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org_id is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.tickets t
    where t.org_id = v_org_id
      and t.id = p_ticket_id
  ) then
    raise exception 'Ticket not found' using errcode = 'P0002';
  end if;

  if not public.can_access_ticket(p_ticket_id) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  return query
  select ta.path
  from public.ticket_attachments ta
  where ta.org_id = v_org_id
    and ta.ticket_id = p_ticket_id
  union all
  select ca.path
  from public.ticket_comment_attachments ca
  where ca.org_id = v_org_id
    and ca.ticket_id = p_ticket_id;

  delete from public.tickets
  where org_id = v_org_id
    and id = p_ticket_id;
end;
$$;

create or replace function public.add_ticket_attachments (p_ticket_id uuid, p_attachments jsonb) returns table (
  id uuid,
  path text,
  name text,
  size bigint,
  mime text,
  created_at timestamptz,
  uploader_id uuid
) language plpgsql security definer
set
  search_path = public as $$
declare
  v_auth_uid uuid := auth.uid();
  v_org_id uuid := public.get_current_org_id();
  v_now timestamptz := now();
begin
  if v_auth_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org_id is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if p_attachments is null or p_attachments = '[]'::jsonb then
    raise exception 'At least one attachment is required' using errcode = '23514';
  end if;

  if not exists (
    select 1
    from public.tickets t
    where t.org_id = v_org_id
      and t.id = p_ticket_id
  ) then
    raise exception 'Ticket not found' using errcode = 'P0002';
  end if;

  if not public.can_access_ticket(p_ticket_id) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_attachments) as elem
    where elem ->> 'path' is null
      or elem ->> 'path' = ''
      or elem ->> 'name' is null
      or elem ->> 'name' = ''
      or elem ->> 'size' is null
  ) then
    raise exception 'Each attachment must have path, name, and size' using errcode = '23514';
  end if;

  return query
  insert into public.ticket_attachments (org_id, ticket_id, uploader_id, path, name, size, mime, created_at)
  select
    v_org_id,
    p_ticket_id,
    v_auth_uid,
    (elem ->> 'path')::text,
    (elem ->> 'name')::text,
    (elem ->> 'size')::bigint,
    nullif(elem ->> 'mime', ''),
    v_now
  from jsonb_array_elements(p_attachments) as elem
  returning ticket_attachments.id, ticket_attachments.path, ticket_attachments.name, ticket_attachments.size, ticket_attachments.mime, ticket_attachments.created_at, ticket_attachments.uploader_id;
end;
$$;

create or replace function public.delete_ticket_attachment (p_ticket_id uuid, p_attachment_id uuid) returns table (storage_path text) language plpgsql security definer
set
  search_path = public as $$
declare
  v_auth_uid uuid := auth.uid();
  v_org_id uuid := public.get_current_org_id();
  v_path text;
begin
  if v_auth_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org_id is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.tickets t
    where t.org_id = v_org_id
      and t.id = p_ticket_id
  ) then
    raise exception 'Ticket not found' using errcode = 'P0002';
  end if;

  if not public.can_access_ticket(p_ticket_id) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  select ta.path
  into v_path
  from public.ticket_attachments ta
  where ta.org_id = v_org_id
    and ta.ticket_id = p_ticket_id
    and ta.id = p_attachment_id;

  if v_path is null then
    raise exception 'Attachment not found' using errcode = 'P0002';
  end if;

  delete from public.ticket_attachments
  where org_id = v_org_id
    and ticket_id = p_ticket_id
    and id = p_attachment_id;

  return query
  select v_path;
end;
$$;

create or replace function public.add_ticket_comment_attachments (
  p_ticket_id uuid,
  p_comment_id uuid,
  p_attachments jsonb
) returns table (
  id uuid,
  path text,
  name text,
  size bigint,
  mime text
) language plpgsql security definer
set
  search_path = public as $$
declare
  v_auth_uid uuid := auth.uid();
  v_org_id uuid := public.get_current_org_id();
begin
  if v_auth_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org_id is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if p_attachments is null or p_attachments = '[]'::jsonb then
    raise exception 'At least one attachment is required' using errcode = '23514';
  end if;

  if not exists (
    select 1
    from public.tickets t
    where t.org_id = v_org_id
      and t.id = p_ticket_id
  ) then
    raise exception 'Ticket not found' using errcode = 'P0002';
  end if;

  if not public.can_access_ticket(p_ticket_id) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.ticket_comments c
    where c.org_id = v_org_id
      and c.ticket_id = p_ticket_id
      and c.id = p_comment_id
  ) then
    raise exception 'Comment not found' using errcode = 'P0002';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_attachments) as elem
    where elem ->> 'path' is null
      or elem ->> 'path' = ''
      or elem ->> 'name' is null
      or elem ->> 'name' = ''
      or elem ->> 'size' is null
  ) then
    raise exception 'Each attachment must have path, name, and size' using errcode = '23514';
  end if;

  return query
  insert into public.ticket_comment_attachments (org_id, ticket_id, comment_id, uploader_id, path, name, size, mime)
  select
    v_org_id,
    p_ticket_id,
    p_comment_id,
    v_auth_uid,
    (elem ->> 'path')::text,
    (elem ->> 'name')::text,
    (elem ->> 'size')::bigint,
    nullif(elem ->> 'mime', '')
  from jsonb_array_elements(p_attachments) as elem
  returning ticket_comment_attachments.id, ticket_comment_attachments.path, ticket_comment_attachments.name, ticket_comment_attachments.size, ticket_comment_attachments.mime;
end;
$$;

create or replace function public.delete_ticket_comment_attachment (
  p_ticket_id uuid,
  p_comment_id uuid,
  p_attachment_id uuid
) returns table (storage_path text) language plpgsql security definer
set
  search_path = public as $$
declare
  v_auth_uid uuid := auth.uid();
  v_org_id uuid := public.get_current_org_id();
  v_path text;
begin
  if v_auth_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org_id is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.tickets t
    where t.org_id = v_org_id
      and t.id = p_ticket_id
  ) then
    raise exception 'Ticket not found' using errcode = 'P0002';
  end if;

  if not public.can_access_ticket(p_ticket_id) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.ticket_comments c
    where c.org_id = v_org_id
      and c.ticket_id = p_ticket_id
      and c.id = p_comment_id
  ) then
    raise exception 'Comment not found' using errcode = 'P0002';
  end if;

  select ca.path
  into v_path
  from public.ticket_comment_attachments ca
  where ca.org_id = v_org_id
    and ca.ticket_id = p_ticket_id
    and ca.comment_id = p_comment_id
    and ca.id = p_attachment_id;

  if v_path is null then
    raise exception 'Attachment not found' using errcode = 'P0002';
  end if;

  delete from public.ticket_comment_attachments
  where org_id = v_org_id
    and ticket_id = p_ticket_id
    and comment_id = p_comment_id
    and id = p_attachment_id;

  return query
  select v_path;
end;
$$;

create or replace function public.update_ticket_comment (p_ticket_id uuid, p_comment_id uuid, p_body text) returns void language plpgsql security definer
set
  search_path = public as $$
declare
  v_auth_uid uuid := auth.uid();
  v_org_id uuid := public.get_current_org_id();
  v_old_body text;
  v_updated_at timestamptz := now();
begin
  if v_auth_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org_id is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if nullif(btrim(p_body), '') is null then
    raise exception 'Comment body is required' using errcode = '23514';
  end if;

  if not exists (
    select 1
    from public.tickets t
    where t.org_id = v_org_id
      and t.id = p_ticket_id
  ) then
    raise exception 'Ticket not found' using errcode = 'P0002';
  end if;

  if not public.can_access_ticket(p_ticket_id) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  select c.body
  into v_old_body
  from public.ticket_comments c
  where c.org_id = v_org_id
    and c.ticket_id = p_ticket_id
    and c.id = p_comment_id;

  if not found then
    raise exception 'Comment not found' using errcode = 'P0002';
  end if;

  update public.ticket_comments
  set
    body = btrim(p_body),
    updated_at = v_updated_at
  where org_id = v_org_id
    and ticket_id = p_ticket_id
    and id = p_comment_id;

  insert into public.ticket_events (org_id, ticket_id, actor_id, type, payload, created_at)
  values (
    v_org_id,
    p_ticket_id,
    v_auth_uid,
    'comment_updated',
    jsonb_build_object('commentId', p_comment_id, 'from', v_old_body, 'updatedAt', v_updated_at),
    v_updated_at
  );

  update public.tickets
  set updated_at = v_updated_at
  where org_id = v_org_id
    and id = p_ticket_id;
end;
$$;

-- Screen share runs on private Realtime channels:
--   screen:<sharer>            requests to a person; anyone in their organization may ask
--   screen:<sharer>:<viewer>   one viewing session; only those two people may join
create or replace function public.can_join_screen_channel (p_topic text) returns boolean language sql stable security definer
set
  search_path = public as $$
  select case
    when p_topic ~ '^screen:[0-9a-f-]{36}$' then exists (
      select 1
      from public.users u
      where u.auth_user_id::text = split_part(p_topic, ':', 2)
        and u.org_id = public.get_current_org_id()
        and u.deactivated_at is null
    )
    when p_topic ~ '^screen:[0-9a-f-]{36}:[0-9a-f-]{36}$' then auth.uid()::text in (split_part(p_topic, ':', 2), split_part(p_topic, ':', 3))
    and (
      select count(*)
      from public.users u
      where u.auth_user_id::text in (split_part(p_topic, ':', 2), split_part(p_topic, ':', 3))
        and u.org_id = public.get_current_org_id()
        and u.deactivated_at is null
    ) = 2
    else false
  end;
$$;

-- Each time the app opens: a new installation is added, a known one refreshed, and one someone else last used
-- moves to the caller. A push token belongs to one installation, so a token that moved here leaves the old one.
create or replace function public.register_device (
  p_install_id uuid,
  p_platform text,
  p_push_token text default null,
  p_brand text default null,
  p_model text default null,
  p_os_version text default null,
  p_app_version text default null
) returns void language plpgsql security definer
set
  search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  update public.user_devices
  set push_token = null
  where push_token = p_push_token
    and install_id <> p_install_id;

  insert into public.user_devices (org_id, user_id, install_id, push_token, platform, brand, model, os_version, app_version)
  values (public.get_current_org_id(), auth.uid(), p_install_id, p_push_token, p_platform, p_brand, p_model, p_os_version, p_app_version)
  on conflict (install_id) do update
  set org_id = excluded.org_id,
      user_id = excluded.user_id,
      push_token = excluded.push_token,
      platform = excluded.platform,
      brand = excluded.brand,
      model = excluded.model,
      os_version = excluded.os_version,
      app_version = excluded.app_version,
      last_seen_at = now();
end;
$$;

-- Signing out on a device stops its push; the device itself stays known.
create or replace function public.sign_out_device (p_install_id uuid) returns void language sql security definer
set
  search_path = public as $$
  update public.user_devices
  set push_token = null
  where install_id = p_install_id
    and user_id = auth.uid();
$$;

-- Hands the brief:refresh task the next tickets to read: changed then quiet for 2 minutes (a burst of comments is
-- read once), changing for 30 minutes without a pause, or read by an older prompt. The latest change goes first, so
-- a backlog (the first fill, a new prompt) doesn't hold up what people are writing now. A claim expires after
-- 10 minutes so a crashed run doesn't hold a ticket.
create or replace function public.claim_stale_ticket_briefs (p_limit integer, p_prompt_version integer) returns setof public.ticket_briefs language sql security definer
set
  search_path = public as $$
  update public.ticket_briefs b
  set claimed_at = now()
  where b.ticket_id in (
    select c.ticket_id
    from public.ticket_briefs c
    join public.tickets t on t.org_id = c.org_id and t.id = c.ticket_id
    join public.organizations o on o.id = c.org_id
    where t.status <> 'closed'
      and o.ai_brief_enabled
      and c.attempts < 5
      and (c.claimed_at is null or c.claimed_at < now() - interval '10 minutes')
      and (
        c.stale_at <= now() - interval '2 minutes'
        or c.stale_since <= now() - interval '30 minutes'
        or (c.stale_at is null and c.prompt_version is distinct from p_prompt_version)
      )
    order by c.stale_at desc nulls last
    limit p_limit
    for update of c skip locked
  )
  returning b.*;
$$;

-- Takes the next people due today's email, marking them first so a second run can't pick them too. Someone whose send
-- fails is handed back by the task; a run killed midway costs those people that day's email, never a duplicate.
create or replace function public.claim_brief_emails (p_today date, p_limit integer) returns table (auth_user_id uuid, email text) language sql security definer
set
  search_path = public as $$
  update public.users u
  set brief_email_sent_on = p_today
  where u.auth_user_id in (
    select c.auth_user_id
    from public.users c
    join public.organizations o on o.id = c.org_id
    where c.deactivated_at is null
      and c.brief_email_notifications
      and c.brief_email_sent_on is distinct from p_today
      and o.ai_brief_enabled
    limit p_limit
    for update of c skip locked
  )
  returning u.auth_user_id, u.email;
$$;

-- What one person's brief is built from, for the email task, which has no session: list_tickets decides what they can
-- see, as it would signed in, so its access rules live in one place. The claims last only for this call's transaction.
create or replace function public.brief_email_input (p_user uuid) returns jsonb language plpgsql security definer
set
  search_path = public as $$
declare
  listed jsonb;
begin
  perform set_config('request.jwt.claims', jsonb_build_object('sub', p_user)::text, true);

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', t.id,
    'number', t.number,
    'title', t.title,
    'status', t.status,
    'created_at', t.created_at,
    'created_by', t.created_by,
    'assigned_to', t.assigned_to,
    'last_event', t.last_event
  )), '[]'::jsonb)
  into listed
  from public.list_tickets(p_statuses => array['open', 'in_progress', 'resolved']) t;

  return jsonb_build_object(
    'tickets', listed,
    'readings', (
      select coalesce(jsonb_agg(jsonb_build_object('ticket_id', b.ticket_id, 'brief', b.brief, 'source_at', b.source_at)), '[]'::jsonb)
      from public.ticket_briefs b
      where b.ticket_id in (select (l ->> 'id')::uuid from jsonb_array_elements(listed) l)
    ),
    'people', (
      select coalesce(jsonb_object_agg(u.auth_user_id, trim(u.first_name || ' ' || u.last_name)), '{}'::jsonb)
      from public.users u
      where u.org_id = public.get_current_org_id()
    )
  );
end;
$$;

-- Supabase grants EXECUTE on new public functions to anon and authenticated by default; the PUBLIC revokes below don't cover those.
revoke
execute on all functions in schema public
from
  anon,
  authenticated;

alter default privileges in schema public
revoke
execute on functions
from
  anon,
  authenticated;

revoke all on function public.get_current_org_id ()
from
  public;

revoke all on function public.update_me (text, text, text, text)
from
  public;

revoke all on function public.touch_last_seen ()
from
  public;

revoke all on function public.update_notifications (boolean, jsonb, boolean, boolean)
from
  public;

revoke all on function public.is_current_user_manager ()
from
  public;

revoke all on function public.update_organization (text, text)
from
  public;

revoke all on function public.get_me ()
from
  public;

revoke all on function public.get_workspace ()
from
  public;

revoke all on function public.ensure_ticket_assignee_active ()
from
  public;

revoke all on function public.deactivate_org_user (uuid, uuid)
from
  public;

revoke all on function public.reactivate_org_user (uuid)
from
  public;

revoke all on function public.create_ticket_inbound (text, text, text, text, text)
from
  public;

revoke all on function public.list_teams ()
from
  public;

revoke all on function public.create_team (text, uuid[], uuid[])
from
  public;

revoke all on function public.update_team (uuid, text)
from
  public;

revoke all on function public.delete_team (uuid)
from
  public;

revoke all on function public.upsert_team_assignment (uuid, uuid, text)
from
  public;

revoke all on function public.remove_team_assignment (uuid, uuid, text)
from
  public;

revoke all on function public.is_thread_participant (uuid, uuid)
from
  public;

revoke all on function public.create_chat_thread (uuid[], text)
from
  public;

revoke all on function public.send_chat_message (uuid, uuid, text, jsonb, uuid)
from
  public;

revoke all on function public.add_chat_participant (uuid, uuid)
from
  public;

revoke all on function public.remove_chat_participant (uuid, uuid)
from
  public;

revoke all on function public.delete_chat_thread (uuid)
from
  public;

revoke all on function public.delete_chat_message (uuid, uuid)
from
  public;

revoke all on function public.update_chat_message (uuid, uuid, text)
from
  public;

revoke all on function public.set_chat_reaction (uuid, uuid, text)
from
  public;

revoke all on function public.mark_chat_thread_read (uuid)
from
  public;

revoke all on function public.list_threads ()
from
  public;

revoke all on function public.list_chat_messages (uuid)
from
  public;

revoke all on function public.list_notes ()
from
  public;

revoke all on function public.create_note (text, text)
from
  public;

revoke all on function public.update_note (uuid, text, text)
from
  public;

revoke all on function public.delete_note (uuid)
from
  public;

revoke all on function public.create_ticket (uuid, text, text, text)
from
  public;

revoke all on function public.ticket_activity (uuid, uuid)
from
  public;

revoke all on function public.list_tickets (
  text,
  bigint,
  text[],
  text[],
  uuid[],
  uuid[],
  uuid[],
  boolean,
  uuid[],
  int,
  timestamptz,
  uuid
)
from
  public;

revoke all on function public.get_ticket (uuid)
from
  public;

revoke all on function public.can_access_ticket (uuid)
from
  public;

revoke all on function public.update_ticket (uuid, text, text, text, text, uuid)
from
  public;

revoke all on function public.create_ticket_comment (uuid, text)
from
  public;

revoke all on function public.delete_ticket_comment (uuid, uuid)
from
  public;

revoke all on function public.set_ticket_reaction (uuid, text, boolean, uuid)
from
  public;

revoke all on function public.delete_ticket (uuid)
from
  public;

revoke all on function public.add_ticket_attachments (uuid, jsonb)
from
  public;

revoke all on function public.delete_ticket_attachment (uuid, uuid)
from
  public;

revoke all on function public.add_ticket_comment_attachments (uuid, uuid, jsonb)
from
  public;

revoke all on function public.delete_ticket_comment_attachment (uuid, uuid, uuid)
from
  public;

revoke all on function public.update_ticket_comment (uuid, uuid, text)
from
  public;

revoke all on function public.can_join_screen_channel (text)
from
  public;

revoke all on function public.register_device (uuid, text, text, text, text, text, text)
from
  public;

revoke all on function public.sign_out_device (uuid)
from
  public;

revoke all on function public.mark_ticket_brief_stale ()
from
  public;

revoke all on function public.queue_org_ticket_briefs (uuid)
from
  public;

revoke all on function public.queue_ticket_briefs_on_enable ()
from
  public;

revoke all on function public.claim_stale_ticket_briefs (integer, integer)
from
  public;

revoke all on function public.claim_brief_emails (date, integer)
from
  public;

revoke all on function public.brief_email_input (uuid)
from
  public;

grant
execute on function public.get_current_org_id () to authenticated;

grant
execute on function public.update_me (text, text, text, text) to authenticated;

grant
execute on function public.touch_last_seen () to authenticated;

grant
execute on function public.update_notifications (boolean, jsonb, boolean, boolean) to authenticated;

grant
execute on function public.is_current_user_manager () to authenticated;

grant
execute on function public.update_organization (text, text) to authenticated;

grant
execute on function public.get_me () to authenticated;

grant
execute on function public.get_workspace () to authenticated;

grant
execute on function public.deactivate_org_user (uuid, uuid) to authenticated;

grant
execute on function public.reactivate_org_user (uuid) to authenticated;

grant
execute on function public.create_ticket_inbound (text, text, text, text, text) to service_role;

grant
execute on function public.list_teams () to authenticated;

grant
execute on function public.create_team (text, uuid[], uuid[]) to authenticated;

grant
execute on function public.update_team (uuid, text) to authenticated;

grant
execute on function public.delete_team (uuid) to authenticated;

grant
execute on function public.upsert_team_assignment (uuid, uuid, text) to authenticated;

grant
execute on function public.remove_team_assignment (uuid, uuid, text) to authenticated;

grant
execute on function public.is_thread_participant (uuid, uuid) to authenticated;

grant
execute on function public.create_chat_thread (uuid[], text) to authenticated;

grant
execute on function public.send_chat_message (uuid, uuid, text, jsonb, uuid) to authenticated;

grant
execute on function public.add_chat_participant (uuid, uuid) to authenticated;

grant
execute on function public.remove_chat_participant (uuid, uuid) to authenticated;

grant
execute on function public.delete_chat_thread (uuid) to authenticated;

grant
execute on function public.delete_chat_message (uuid, uuid) to authenticated;

grant
execute on function public.update_chat_message (uuid, uuid, text) to authenticated;

grant
execute on function public.set_chat_reaction (uuid, uuid, text) to authenticated;

grant
execute on function public.mark_chat_thread_read (uuid) to authenticated;

grant
execute on function public.list_threads () to authenticated;

grant
execute on function public.list_chat_messages (uuid) to authenticated;

grant
execute on function public.list_notes () to authenticated;

grant
execute on function public.create_note (text, text) to authenticated;

grant
execute on function public.update_note (uuid, text, text) to authenticated;

grant
execute on function public.delete_note (uuid) to authenticated;

grant
execute on function public.create_ticket (uuid, text, text, text) to authenticated;

grant
execute on function public.list_tickets (
  text,
  bigint,
  text[],
  text[],
  uuid[],
  uuid[],
  uuid[],
  boolean,
  uuid[],
  int,
  timestamptz,
  uuid
) to authenticated;

grant
execute on function public.get_ticket (uuid) to authenticated;

grant
execute on function public.can_access_ticket (uuid) to authenticated;

grant
execute on function public.update_ticket (uuid, text, text, text, text, uuid) to authenticated;

grant
execute on function public.create_ticket_comment (uuid, text) to authenticated;

grant
execute on function public.delete_ticket_comment (uuid, uuid) to authenticated;

grant
execute on function public.set_ticket_reaction (uuid, text, boolean, uuid) to authenticated;

grant
execute on function public.delete_ticket (uuid) to authenticated;

grant
execute on function public.add_ticket_attachments (uuid, jsonb) to authenticated;

grant
execute on function public.delete_ticket_attachment (uuid, uuid) to authenticated;

grant
execute on function public.add_ticket_comment_attachments (uuid, uuid, jsonb) to authenticated;

grant
execute on function public.delete_ticket_comment_attachment (uuid, uuid, uuid) to authenticated;

grant
execute on function public.update_ticket_comment (uuid, uuid, text) to authenticated;

grant
execute on function public.can_join_screen_channel (text) to authenticated;

grant
execute on function public.register_device (uuid, text, text, text, text, text, text) to authenticated;

grant
execute on function public.sign_out_device (uuid) to authenticated;

grant
execute on function public.claim_stale_ticket_briefs (integer, integer) to service_role;

grant
execute on function public.claim_brief_emails (date, integer) to service_role;

grant
execute on function public.brief_email_input (uuid) to service_role;

alter publication supabase_realtime
add table public.chat_messages;

alter publication supabase_realtime
add table public.chat_message_attachments;

alter publication supabase_realtime
add table public.chat_participants;

alter publication supabase_realtime
add table public.chat_threads;

alter publication supabase_realtime
add table public.tickets;

alter publication supabase_realtime
add table public.ticket_events;

alter publication supabase_realtime
add table public.ticket_comments;

alter publication supabase_realtime
add table public.ticket_comment_attachments;

alter publication supabase_realtime
add table public.ticket_reactions;

alter table public.organizations enable row level security;

alter table public.users enable row level security;

alter table public.teams enable row level security;

alter table public.team_assignments enable row level security;

alter table public.tickets enable row level security;

alter table public.ticket_comments enable row level security;

alter table public.ticket_mentions enable row level security;

alter table public.ticket_reactions enable row level security;

alter table public.ticket_events enable row level security;

alter table public.ticket_views enable row level security;

alter table public.ticket_attachments enable row level security;

alter table public.ticket_comment_attachments enable row level security;

alter table public.chat_threads enable row level security;

alter table public.chat_participants enable row level security;

alter table public.chat_messages enable row level security;

alter table public.chat_message_attachments enable row level security;

alter table public.notes enable row level security;

alter table public.user_devices enable row level security;

alter table public.ticket_briefs enable row level security;

create policy organizations_select_own on public.organizations for
select
  to authenticated using (id = public.get_current_org_id ());

create policy users_select_same_org on public.users for
select
  to authenticated using (org_id = public.get_current_org_id ());

create policy users_update_self on public.users
for update
  to authenticated using (
    auth_user_id = auth.uid ()
    and org_id = public.get_current_org_id ()
  )
with
  check (
    auth_user_id = auth.uid ()
    and org_id = public.get_current_org_id ()
  );

create policy tickets_select_same_org on public.tickets for
select
  to authenticated using (public.can_access_ticket (id));

create policy ticket_comments_select_same_org on public.ticket_comments for
select
  to authenticated using (org_id = public.get_current_org_id ());

create policy ticket_mentions_select_own on public.ticket_mentions for
select
  to authenticated using (org_id = public.get_current_org_id ());

create policy ticket_reactions_select_same_org on public.ticket_reactions for
select
  to authenticated using (org_id = public.get_current_org_id ());

create policy ticket_events_select_same_org on public.ticket_events for
select
  to authenticated using (org_id = public.get_current_org_id ());

create policy ticket_attachments_select_same_org on public.ticket_attachments for
select
  to authenticated using (org_id = public.get_current_org_id ());

create policy ticket_comment_attachments_select_same_org on public.ticket_comment_attachments for
select
  to authenticated using (org_id = public.get_current_org_id ());

create policy chat_threads_select_participant on public.chat_threads for
select
  to authenticated using (
    org_id = public.get_current_org_id ()
    and public.is_thread_participant (id)
  );

create policy chat_participants_select_visible on public.chat_participants for
select
  to authenticated using (
    org_id = public.get_current_org_id ()
    and (
      user_id = auth.uid ()
      or public.is_thread_participant (thread_id)
    )
  );

create policy chat_messages_select_participant on public.chat_messages for
select
  to authenticated using (
    org_id = public.get_current_org_id ()
    and public.is_thread_participant (thread_id)
  );

create policy chat_message_attachments_select_participant on public.chat_message_attachments for
select
  to authenticated using (
    org_id = public.get_current_org_id ()
    and public.is_thread_participant (thread_id)
  );

create policy notes_select_own on public.notes for
select
  to authenticated using (auth.uid () = user_id);

create policy notes_insert_own on public.notes for insert to authenticated
with
  check (auth.uid () = user_id);

create policy notes_update_own on public.notes
for update
  to authenticated using (auth.uid () = user_id)
with
  check (auth.uid () = user_id);

create policy notes_delete_own on public.notes for delete to authenticated using (auth.uid () = user_id);

create policy ticket_briefs_select_accessible on public.ticket_briefs for
select
  to authenticated using (public.can_access_ticket (ticket_id));

-- Screen share runs on private Realtime channels; can_join_screen_channel decides who may join which.
create policy screen_share_receive on realtime.messages for
select
  to authenticated using (
    realtime.messages.extension = 'broadcast'
    and public.can_join_screen_channel (realtime.topic ())
  );

create policy screen_share_send on realtime.messages for insert to authenticated
with
  check (
    realtime.messages.extension = 'broadcast'
    and public.can_join_screen_channel (realtime.topic ())
  );

-- Ticket notifications reach a person's open desktop apps on the private Realtime channel notify:<auth user id>.
-- Only that person may listen; the server sends with the service role, so no one else can post to it.
create policy notify_channel_receive on realtime.messages for
select
  to authenticated using (
    realtime.messages.extension = 'broadcast'
    and realtime.topic () = 'notify:' || auth.uid ()::text
  );

insert into
  storage.buckets (
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
  )
values
  (
    'user-avatars',
    'user-avatars',
    true,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'org-logos',
    'org-logos',
    true,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'chat-thread-icons',
    'chat-thread-icons',
    true,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'chat-attachments',
    'chat-attachments',
    false,
    1048576,
    null
  ),
  (
    'ticket-attachments',
    'ticket-attachments',
    false,
    1048576,
    null
  )
on conflict (id) do update
set
  name = excluded.name,
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy storage_user_avatars_insert_org on storage.objects for insert to authenticated
with
  check (
    bucket_id = 'user-avatars'
    and split_part(name, '/', 1) = coalesce(public.get_current_org_id ()::text, '')
    and split_part(name, '/', 2) <> ''
    and split_part(name, '/', 3) <> ''
    and split_part(name, '/', 4) = ''
    and split_part(name, '/', 2) = coalesce(auth.uid ()::text, '')
  );

create policy storage_user_avatars_update_org on storage.objects
for update
  to authenticated using (
    bucket_id = 'user-avatars'
    and split_part(name, '/', 1) = coalesce(public.get_current_org_id ()::text, '')
    and split_part(name, '/', 2) <> ''
    and split_part(name, '/', 3) <> ''
    and split_part(name, '/', 4) = ''
    and split_part(name, '/', 2) = coalesce(auth.uid ()::text, '')
  )
with
  check (
    bucket_id = 'user-avatars'
    and split_part(name, '/', 1) = coalesce(public.get_current_org_id ()::text, '')
    and split_part(name, '/', 2) <> ''
    and split_part(name, '/', 3) <> ''
    and split_part(name, '/', 4) = ''
    and split_part(name, '/', 2) = coalesce(auth.uid ()::text, '')
  );

create policy storage_user_avatars_delete_org on storage.objects for delete to authenticated using (
  bucket_id = 'user-avatars'
  and split_part(name, '/', 1) = coalesce(public.get_current_org_id ()::text, '')
  and split_part(name, '/', 2) <> ''
  and split_part(name, '/', 3) <> ''
  and split_part(name, '/', 4) = ''
  and split_part(name, '/', 2) = coalesce(auth.uid ()::text, '')
);

create policy storage_org_logos_insert_org on storage.objects for insert to authenticated
with
  check (
    bucket_id = 'org-logos'
    and public.is_current_user_manager ()
    and split_part(name, '/', 1) = coalesce(public.get_current_org_id ()::text, '')
    and split_part(name, '/', 2) <> ''
    and split_part(name, '/', 3) = ''
  );

create policy storage_org_logos_update_org on storage.objects
for update
  to authenticated using (
    bucket_id = 'org-logos'
    and public.is_current_user_manager ()
    and split_part(name, '/', 1) = coalesce(public.get_current_org_id ()::text, '')
    and split_part(name, '/', 2) <> ''
    and split_part(name, '/', 3) = ''
  )
with
  check (
    bucket_id = 'org-logos'
    and public.is_current_user_manager ()
    and split_part(name, '/', 1) = coalesce(public.get_current_org_id ()::text, '')
    and split_part(name, '/', 2) <> ''
    and split_part(name, '/', 3) = ''
  );

create policy storage_org_logos_delete_org on storage.objects for delete to authenticated using (
  bucket_id = 'org-logos'
  and public.is_current_user_manager ()
  and split_part(name, '/', 1) = coalesce(public.get_current_org_id ()::text, '')
  and split_part(name, '/', 2) <> ''
  and split_part(name, '/', 3) = ''
);

create policy storage_chat_thread_icons_insert_org on storage.objects for insert to authenticated
with
  check (
    bucket_id = 'chat-thread-icons'
    and split_part(name, '/', 1) = coalesce(public.get_current_org_id ()::text, '')
    and split_part(name, '/', 2) <> ''
    and split_part(name, '/', 3) <> ''
    and split_part(name, '/', 4) = ''
    and exists (
      select
        1
      from
        public.chat_threads t
      where
        t.org_id = public.get_current_org_id ()
        and t.id::text = split_part(name, '/', 2)
        and public.is_thread_participant (t.id)
    )
  );

create policy storage_chat_thread_icons_update_org on storage.objects
for update
  to authenticated using (
    bucket_id = 'chat-thread-icons'
    and split_part(name, '/', 1) = coalesce(public.get_current_org_id ()::text, '')
    and split_part(name, '/', 2) <> ''
    and split_part(name, '/', 3) <> ''
    and split_part(name, '/', 4) = ''
    and exists (
      select
        1
      from
        public.chat_threads t
      where
        t.org_id = public.get_current_org_id ()
        and t.id::text = split_part(name, '/', 2)
        and public.is_thread_participant (t.id)
    )
  )
with
  check (
    bucket_id = 'chat-thread-icons'
    and split_part(name, '/', 1) = coalesce(public.get_current_org_id ()::text, '')
    and split_part(name, '/', 2) <> ''
    and split_part(name, '/', 3) <> ''
    and split_part(name, '/', 4) = ''
    and exists (
      select
        1
      from
        public.chat_threads t
      where
        t.org_id = public.get_current_org_id ()
        and t.id::text = split_part(name, '/', 2)
        and public.is_thread_participant (t.id)
    )
  );

create policy storage_chat_thread_icons_delete_org on storage.objects for delete to authenticated using (
  bucket_id = 'chat-thread-icons'
  and split_part(name, '/', 1) = coalesce(public.get_current_org_id ()::text, '')
  and split_part(name, '/', 2) <> ''
  and split_part(name, '/', 3) <> ''
  and split_part(name, '/', 4) = ''
  and exists (
    select
      1
    from
      public.chat_threads t
    where
      t.org_id = public.get_current_org_id ()
      and t.id::text = split_part(name, '/', 2)
      and public.is_thread_participant (t.id)
  )
);

create policy storage_chat_attachments_insert_org on storage.objects for insert to authenticated
with
  check (
    bucket_id = 'chat-attachments'
    and split_part(name, '/', 1) = coalesce(public.get_current_org_id ()::text, '')
    and split_part(name, '/', 2) <> ''
    and split_part(name, '/', 3) <> ''
    and split_part(name, '/', 4) <> ''
    and split_part(name, '/', 5) = ''
    and exists (
      select
        1
      from
        public.chat_participants cp
      where
        cp.org_id = public.get_current_org_id ()
        and cp.thread_id::text = split_part(name, '/', 2)
        and cp.user_id = auth.uid ()
    )
  );

create policy storage_chat_attachments_update_org on storage.objects
for update
  to authenticated using (
    bucket_id = 'chat-attachments'
    and split_part(name, '/', 1) = coalesce(public.get_current_org_id ()::text, '')
    and split_part(name, '/', 2) <> ''
    and split_part(name, '/', 3) <> ''
    and split_part(name, '/', 4) <> ''
    and split_part(name, '/', 5) = ''
    and exists (
      select
        1
      from
        public.chat_participants cp
      where
        cp.org_id = public.get_current_org_id ()
        and cp.thread_id::text = split_part(name, '/', 2)
        and cp.user_id = auth.uid ()
    )
  )
with
  check (
    bucket_id = 'chat-attachments'
    and split_part(name, '/', 1) = coalesce(public.get_current_org_id ()::text, '')
    and split_part(name, '/', 2) <> ''
    and split_part(name, '/', 3) <> ''
    and split_part(name, '/', 4) <> ''
    and split_part(name, '/', 5) = ''
    and exists (
      select
        1
      from
        public.chat_participants cp
      where
        cp.org_id = public.get_current_org_id ()
        and cp.thread_id::text = split_part(name, '/', 2)
        and cp.user_id = auth.uid ()
    )
  );

create policy storage_chat_attachments_delete_org on storage.objects for delete to authenticated using (
  bucket_id = 'chat-attachments'
  and split_part(name, '/', 1) = coalesce(public.get_current_org_id ()::text, '')
  and split_part(name, '/', 2) <> ''
  and split_part(name, '/', 3) <> ''
  and split_part(name, '/', 4) <> ''
  and split_part(name, '/', 5) = ''
  and exists (
    select
      1
    from
      public.chat_participants cp
    where
      cp.org_id = public.get_current_org_id ()
      and cp.thread_id::text = split_part(name, '/', 2)
      and cp.user_id = auth.uid ()
  )
);

create policy storage_ticket_attachments_insert_org on storage.objects for insert to authenticated
with
  check (
    bucket_id = 'ticket-attachments'
    and split_part(name, '/', 1) = coalesce(public.get_current_org_id ()::text, '')
    and split_part(name, '/', 2) <> ''
    and exists (
      select
        1
      from
        public.tickets t
      where
        t.org_id = public.get_current_org_id ()
        and t.id::text = split_part(name, '/', 2)
        and (
          t.created_by = auth.uid ()
          or t.assigned_to = auth.uid ()
          or exists (
            select
              1
            from
              public.team_assignments supervisor
              join public.team_assignments member on member.org_id = supervisor.org_id
              and member.team_id = supervisor.team_id
              and member.user_id in (t.created_by, t.assigned_to)
            where
              supervisor.org_id = public.get_current_org_id ()
              and supervisor.user_id = auth.uid ()
              and supervisor.relation = 'supervisor'
          )
        )
    )
    and (
      (
        split_part(name, '/', 3) <> ''
        and split_part(name, '/', 3) <> 'comments'
        and split_part(name, '/', 4) = ''
      )
      or (
        split_part(name, '/', 3) = 'comments'
        and split_part(name, '/', 4) <> ''
        and split_part(name, '/', 5) <> ''
        and split_part(name, '/', 6) = ''
        and exists (
          select
            1
          from
            public.ticket_comments c
          where
            c.org_id = public.get_current_org_id ()
            and c.ticket_id::text = split_part(name, '/', 2)
            and c.id::text = split_part(name, '/', 4)
        )
      )
    )
  );

create policy storage_ticket_attachments_update_org on storage.objects
for update
  to authenticated using (
    bucket_id = 'ticket-attachments'
    and split_part(name, '/', 1) = coalesce(public.get_current_org_id ()::text, '')
    and split_part(name, '/', 2) <> ''
    and exists (
      select
        1
      from
        public.tickets t
      where
        t.org_id = public.get_current_org_id ()
        and t.id::text = split_part(name, '/', 2)
        and (
          t.created_by = auth.uid ()
          or t.assigned_to = auth.uid ()
          or exists (
            select
              1
            from
              public.team_assignments supervisor
              join public.team_assignments member on member.org_id = supervisor.org_id
              and member.team_id = supervisor.team_id
              and member.user_id in (t.created_by, t.assigned_to)
            where
              supervisor.org_id = public.get_current_org_id ()
              and supervisor.user_id = auth.uid ()
              and supervisor.relation = 'supervisor'
          )
        )
    )
    and (
      (
        split_part(name, '/', 3) <> ''
        and split_part(name, '/', 3) <> 'comments'
        and split_part(name, '/', 4) = ''
      )
      or (
        split_part(name, '/', 3) = 'comments'
        and split_part(name, '/', 4) <> ''
        and split_part(name, '/', 5) <> ''
        and split_part(name, '/', 6) = ''
        and exists (
          select
            1
          from
            public.ticket_comments c
          where
            c.org_id = public.get_current_org_id ()
            and c.ticket_id::text = split_part(name, '/', 2)
            and c.id::text = split_part(name, '/', 4)
        )
      )
    )
  )
with
  check (
    bucket_id = 'ticket-attachments'
    and split_part(name, '/', 1) = coalesce(public.get_current_org_id ()::text, '')
    and split_part(name, '/', 2) <> ''
    and exists (
      select
        1
      from
        public.tickets t
      where
        t.org_id = public.get_current_org_id ()
        and t.id::text = split_part(name, '/', 2)
        and (
          t.created_by = auth.uid ()
          or t.assigned_to = auth.uid ()
          or exists (
            select
              1
            from
              public.team_assignments supervisor
              join public.team_assignments member on member.org_id = supervisor.org_id
              and member.team_id = supervisor.team_id
              and member.user_id in (t.created_by, t.assigned_to)
            where
              supervisor.org_id = public.get_current_org_id ()
              and supervisor.user_id = auth.uid ()
              and supervisor.relation = 'supervisor'
          )
        )
    )
    and (
      (
        split_part(name, '/', 3) <> ''
        and split_part(name, '/', 3) <> 'comments'
        and split_part(name, '/', 4) = ''
      )
      or (
        split_part(name, '/', 3) = 'comments'
        and split_part(name, '/', 4) <> ''
        and split_part(name, '/', 5) <> ''
        and split_part(name, '/', 6) = ''
        and exists (
          select
            1
          from
            public.ticket_comments c
          where
            c.org_id = public.get_current_org_id ()
            and c.ticket_id::text = split_part(name, '/', 2)
            and c.id::text = split_part(name, '/', 4)
        )
      )
    )
  );

create policy storage_ticket_attachments_delete_org on storage.objects for delete to authenticated using (
  bucket_id = 'ticket-attachments'
  and split_part(name, '/', 1) = coalesce(public.get_current_org_id ()::text, '')
  and split_part(name, '/', 2) <> ''
  and exists (
    select
      1
    from
      public.tickets t
    where
      t.org_id = public.get_current_org_id ()
      and t.id::text = split_part(name, '/', 2)
      and (
        t.created_by = auth.uid ()
        or t.assigned_to = auth.uid ()
        or exists (
          select
            1
          from
            public.team_assignments supervisor
            join public.team_assignments member on member.org_id = supervisor.org_id
            and member.team_id = supervisor.team_id
            and member.user_id in (t.created_by, t.assigned_to)
          where
            supervisor.org_id = public.get_current_org_id ()
            and supervisor.user_id = auth.uid ()
            and supervisor.relation = 'supervisor'
        )
      )
  )
  and (
    (
      split_part(name, '/', 3) <> ''
      and split_part(name, '/', 3) <> 'comments'
      and split_part(name, '/', 4) = ''
    )
    or (
      split_part(name, '/', 3) = 'comments'
      and split_part(name, '/', 4) <> ''
      and split_part(name, '/', 5) <> ''
      and split_part(name, '/', 6) = ''
      and exists (
        select
          1
        from
          public.ticket_comments c
        where
          c.org_id = public.get_current_org_id ()
          and c.ticket_id::text = split_part(name, '/', 2)
          and c.id::text = split_part(name, '/', 4)
      )
    )
  )
);

commit;
