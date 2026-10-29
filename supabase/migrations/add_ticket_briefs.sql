begin;

-- An organization can turn the daily brief off; its ticket content is sent to Anthropic only while it is on.
alter table public.organizations
add column ai_brief_enabled boolean not null default true;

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

create index idx_ticket_briefs_stale_at on public.ticket_briefs (stale_at)
where
  stale_at is not null;

alter table public.ticket_briefs enable row level security;

create policy ticket_briefs_select_accessible on public.ticket_briefs for
select
  to authenticated using (public.can_access_ticket (ticket_id));

grant
select
  on public.ticket_briefs to authenticated;

-- Queues a ticket when something the AI reads changes: its title, description, status or assignee, or a comment
-- added, edited or deleted. Priority alone doesn't count, nor do tickets of an organization with the brief off.
-- tg_argv[0] names the column that holds the ticket id: id on tickets, ticket_id on comments.
create or replace function public.mark_ticket_brief_stale () returns trigger language plpgsql security definer
set
  search_path = public as $$
declare
  r jsonb := to_jsonb(case when tg_op = 'DELETE' then old else new end);
  v_ticket_id uuid := (r ->> tg_argv[0])::uuid;
  v_org_id uuid := (r ->> 'org_id')::uuid;
begin
  -- A comment deleted along with its ticket leaves nothing to queue.
  if not exists (
    select 1
    from public.tickets t
    join public.organizations o on o.id = t.org_id
    where t.id = v_ticket_id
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

-- Queues an organization's open tickets, when the migration runs and whenever the brief is turned back on.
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

grant
execute on function public.claim_stale_ticket_briefs (integer, integer) to service_role;

select
  public.queue_org_ticket_briefs (id)
from
  public.organizations
where
  ai_brief_enabled;

commit;
