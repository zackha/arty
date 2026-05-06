begin;

-- 1. table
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

create index ticket_mentions_ticket_user_idx on public.ticket_mentions (ticket_id, user_id);

-- 2. access
grant
select
  on public.ticket_mentions to authenticated;

alter table public.ticket_mentions enable row level security;

create policy ticket_mentions_select_own on public.ticket_mentions for
select
  to authenticated using (org_id = public.get_current_org_id ());

-- 3. can_access_ticket — adds mention check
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
          join public.team_assignments member
            on  member.org_id  = supervisor.org_id
            and member.team_id = supervisor.team_id
            and member.user_id in (t.created_by, t.assigned_to)
          where supervisor.org_id   = public.get_current_org_id()
            and supervisor.user_id  = auth.uid()
            and supervisor.relation = 'supervisor'
        )
        or exists (
          select 1
          from public.ticket_mentions m
          where m.ticket_id = p_ticket_id
            and m.user_id   = auth.uid()
            and m.org_id    = public.get_current_org_id()
        )
      )
  );
$$;

-- 4. list_tickets — adds mention to WHERE, sort_group 7 = MENTION / 8 = KAPALI, closed filter fix
create or replace function public.list_tickets (
  p_search text default null,
  p_statuses text[] default null,
  p_priorities text[] default null,
  p_creator_ids uuid[] default null,
  p_assignee_ids uuid[] default null,
  p_team_ids uuid[] default null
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
  last_event jsonb
) language sql stable security definer
set
  search_path = public as $$
  with base as (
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
      (
        select jsonb_build_object(
          'auth_user_id', u.auth_user_id,
          'first_name',   u.first_name,
          'last_name',    u.last_name,
          'email',        u.email,
          'role',         u.role,
          'avatar_path',  u.avatar_path
        )
        from public.users u
        where u.org_id       = public.get_current_org_id()
          and u.auth_user_id = t.created_by
      ) as created_by_user,
      (
        select jsonb_build_object(
          'auth_user_id', u.auth_user_id,
          'first_name',   u.first_name,
          'last_name',    u.last_name,
          'email',        u.email,
          'role',         u.role,
          'avatar_path',  u.avatar_path
        )
        from public.users u
        where u.org_id       = public.get_current_org_id()
          and u.auth_user_id = t.assigned_to
      ) as assigned_to_user,
      case
        when t.created_by   = auth.uid() and t.status = 'resolved'                                                 then 1
        when t.assigned_to  = auth.uid() and t.created_by != auth.uid() and t.status = 'open'                     then 2
        when t.assigned_to  = auth.uid() and t.created_by != auth.uid() and t.status = 'in_progress'              then 3
        when (t.created_by  = auth.uid() or t.assigned_to = auth.uid()) and t.status in ('open', 'in_progress')   then 4
        when t.assigned_to  = auth.uid() and t.status = 'resolved'                                                 then 5
        when t.created_by  != auth.uid() and (t.assigned_to is null or t.assigned_to != auth.uid())
             and exists (
               select 1 from public.ticket_mentions m
               where m.ticket_id = t.id
                 and m.user_id   = auth.uid()
                 and m.org_id    = public.get_current_org_id()
             )                                                                                                       then 7
        when t.status = 'closed'                                                                                    then 8
        else 6
      end as sort_group,
      le.last_event
    from public.tickets t
    left join lateral (
      select jsonb_build_object(
        'type',     combined.type,
        'actor_id', combined.actor_id,
        'payload',  combined.payload,
        'preview',  combined.preview
      ) as last_event
      from (
        select
          'comment'::text   as type,
          c.author_id       as actor_id,
          null::jsonb       as payload,
          left(c.body, 100) as preview,
          c.created_at
        from public.ticket_comments c
        where c.ticket_id = t.id
          and c.org_id    = public.get_current_org_id()
        union all
        select
          ev.type,
          ev.actor_id,
          ev.payload,
          null::text as preview,
          ev.created_at
        from public.ticket_events ev
        where ev.ticket_id = t.id
          and ev.org_id    = public.get_current_org_id()
      ) combined
      order by combined.created_at desc
      limit 1
    ) le on true
    where t.org_id = public.get_current_org_id()
      and (
        t.created_by   = auth.uid()
        or t.assigned_to = auth.uid()
        or exists (
          select 1
          from public.team_assignments supervisor
          join public.team_assignments member
            on  member.org_id  = supervisor.org_id
            and member.team_id = supervisor.team_id
            and member.user_id in (t.created_by, t.assigned_to)
          where supervisor.org_id   = public.get_current_org_id()
            and supervisor.user_id  = auth.uid()
            and supervisor.relation = 'supervisor'
        )
        or exists (
          select 1
          from public.ticket_mentions m
          where m.ticket_id = t.id
            and m.user_id   = auth.uid()
            and m.org_id    = public.get_current_org_id()
        )
      )
      and (
        p_search is null
        or t.title ilike '%' || p_search || '%'
        or coalesce(t.description, '') ilike '%' || p_search || '%'
        or exists (
          select 1
          from public.users u
          where u.auth_user_id = t.created_by
            and u.org_id       = public.get_current_org_id()
            and (
              coalesce(u.first_name || ' ' || u.last_name, '') ilike '%' || p_search || '%'
              or coalesce(u.email, '') ilike '%' || p_search || '%'
            )
        )
      )
      and (
        case
          when p_statuses is null then
            t.status != 'closed'
            or exists (
              select 1
              from public.ticket_mentions m
              where m.ticket_id = t.id
                and m.user_id   = auth.uid()
                and m.org_id    = public.get_current_org_id()
            )
          else t.status = any(p_statuses)
        end
      )
      and (p_priorities  is null or t.priority   = any(p_priorities))
      and (p_creator_ids is null or t.created_by = any(p_creator_ids))
      and (p_assignee_ids is null or t.assigned_to = any(p_assignee_ids))
      and (
        p_team_ids is null
        or exists (
          select 1
          from public.team_assignments ta
          where ta.team_id = any(p_team_ids)
            and ta.user_id = t.assigned_to
            and ta.org_id  = public.get_current_org_id()
        )
      )
  )
  select id, number, title, description, priority, status, created_at, updated_at,
         created_by, assigned_to, created_by_user, assigned_to_user, sort_group, last_event
  from base
  order by sort_group asc, updated_at desc, id desc;
$$;

commit;
