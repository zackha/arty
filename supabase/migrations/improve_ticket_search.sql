begin;

create extension if not exists pg_trgm;

create index if not exists idx_tickets_title_trgm on public.tickets using gin (title gin_trgm_ops);

create index if not exists idx_tickets_description_trgm on public.tickets using gin (description gin_trgm_ops);

drop function if exists public.list_tickets (text, text[], text[], uuid[], uuid[], uuid[]);

drop function if exists public.list_tickets (
  text,
  bigint,
  text[],
  text[],
  uuid[],
  uuid[],
  uuid[]
);

create function public.list_tickets (
  p_search text default null,
  p_number bigint default null,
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
  last_event jsonb,
  my_viewed_at timestamptz
) language sql stable security definer
set
  search_path = public as $$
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
      when t.created_by = auth.uid() and t.status = 'resolved'                                                then 1
      when t.assigned_to = auth.uid() and t.created_by != auth.uid() and t.status = 'open'                    then 2
      when t.created_by != auth.uid() and t.assigned_to != auth.uid()
           and t.status != 'closed' and mc.is_mentioned                                                       then 3
      when t.assigned_to = auth.uid() and t.created_by != auth.uid() and t.status = 'in_progress'             then 4
      when (t.created_by = auth.uid() or t.assigned_to = auth.uid()) and t.status in ('open', 'in_progress')  then 5
      when t.assigned_to = auth.uid() and t.status = 'resolved'                                               then 6
      when t.status = 'closed'                                                                                then 8
      else 7
    end as sort_group,
    le.last_event,
    tv.my_viewed_at
  from public.tickets t
  left join public.users cu on cu.org_id = public.get_current_org_id() and cu.auth_user_id = t.created_by
  left join public.users au on au.org_id = public.get_current_org_id() and au.auth_user_id = t.assigned_to
  left join lateral (
    select exists (
      select 1
      from public.ticket_mentions m
      where m.ticket_id = t.id
        and m.user_id = auth.uid()
        and m.org_id = public.get_current_org_id()
    ) as is_mentioned
  ) mc on true
  left join lateral (
    select jsonb_build_object(
      'type', combined.type,
      'actor_id', combined.actor_id,
      'payload', combined.payload,
      'preview', combined.preview,
      'created_at', combined.created_at
    ) as last_event
    from (
      select
        'comment'::text as type,
        c.author_id as actor_id,
        null::jsonb as payload,
        left(c.body, 100) as preview,
        c.created_at
      from public.ticket_comments c
      where c.ticket_id = t.id
        and c.org_id = public.get_current_org_id()
      union all
      select
        ev.type,
        ev.actor_id,
        ev.payload,
        null::text as preview,
        ev.created_at
      from public.ticket_events ev
      where ev.ticket_id = t.id
        and ev.org_id = public.get_current_org_id()
    ) combined
    order by combined.created_at desc
    limit 1
  ) le on true
  left join lateral (
    select tv_row.viewed_at as my_viewed_at
    from public.ticket_views tv_row
    where tv_row.ticket_id = t.id
      and tv_row.user_id = auth.uid()
  ) tv on true
  where t.org_id = public.get_current_org_id()
    and (
      t.created_by = auth.uid()
      or t.assigned_to = auth.uid()
      or mc.is_mentioned
      or exists (
        select 1
        from public.team_assignments supervisor
        join public.team_assignments member
          on member.org_id = supervisor.org_id
          and member.team_id = supervisor.team_id
          and member.user_id in (t.created_by, t.assigned_to)
        where supervisor.org_id = public.get_current_org_id()
          and supervisor.user_id = auth.uid()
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
          and ta.org_id = public.get_current_org_id()
      )
    )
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
  order by sort_group asc, updated_at desc, id desc;
$$;

revoke all on function public.list_tickets (
  text,
  bigint,
  text[],
  text[],
  uuid[],
  uuid[],
  uuid[]
)
from
  public;

grant
execute on function public.list_tickets (
  text,
  bigint,
  text[],
  text[],
  uuid[],
  uuid[],
  uuid[]
) to authenticated;

commit;
