drop function if exists public.list_tickets (
  int,
  int,
  timestamptz,
  uuid,
  text,
  text[],
  text[],
  uuid[],
  uuid[],
  uuid[],
  int[]
);

create or replace function public.list_tickets (
  p_limit int default 30,
  p_after_grp int default null,
  p_after_updated_at timestamptz default null,
  p_after_id uuid default null,
  p_search text default null,
  p_statuses text[] default null,
  p_priorities text[] default null,
  p_creator_ids uuid[] default null,
  p_assignee_ids uuid[] default null,
  p_team_ids uuid[] default null,
  p_sort_groups int[] default null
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
  sort_group int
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
          'first_name', u.first_name,
          'last_name', u.last_name,
          'email', u.email,
          'role', u.role,
          'avatar_path', u.avatar_path
        )
        from public.users u
        where u.org_id = public.get_current_org_id()
          and u.auth_user_id = t.created_by
      ) as created_by_user,
      (
        select jsonb_build_object(
          'auth_user_id', u.auth_user_id,
          'first_name', u.first_name,
          'last_name', u.last_name,
          'email', u.email,
          'role', u.role,
          'avatar_path', u.avatar_path
        )
        from public.users u
        where u.org_id = public.get_current_org_id()
          and u.auth_user_id = t.assigned_to
      ) as assigned_to_user,
      case
        when t.created_by = auth.uid() and t.status = 'resolved'                                                 then 1
        when t.assigned_to = auth.uid() and t.created_by != auth.uid() and t.status = 'open'                    then 2
        when t.assigned_to = auth.uid() and t.created_by != auth.uid() and t.status = 'in_progress'             then 3
        when (t.created_by = auth.uid() or t.assigned_to = auth.uid()) and t.status in ('open', 'in_progress')  then 4
        when t.assigned_to = auth.uid() and t.status = 'resolved'                                               then 5
        when t.status = 'closed'                                                                                 then 7
        else 6
      end as sort_group
    from public.tickets t
    where t.org_id = public.get_current_org_id()
      and (
        t.created_by = auth.uid()
        or t.assigned_to = auth.uid()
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
      and (
        p_search is null
        or t.title ilike '%' || p_search || '%'
        or coalesce(t.description, '') ilike '%' || p_search || '%'
        or exists (
          select 1
          from public.users u
          where u.auth_user_id = t.created_by
            and u.org_id = public.get_current_org_id()
            and (
              coalesce(u.first_name || ' ' || u.last_name, '') ilike '%' || p_search || '%'
              or coalesce(u.email, '') ilike '%' || p_search || '%'
            )
        )
      )
      and (p_statuses is null or t.status = any(p_statuses))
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
  )
  select id, number, title, description, priority, status, created_at, updated_at,
         created_by, assigned_to, created_by_user, assigned_to_user, sort_group
  from base
  where (
    p_after_grp is null
    or sort_group > p_after_grp
    or (
      sort_group = p_after_grp
      and (
        updated_at < p_after_updated_at
        or (updated_at = p_after_updated_at and id < p_after_id)
      )
    )
  )
  and (p_sort_groups is null or sort_group = any(p_sort_groups))
  order by sort_group asc, updated_at desc, id desc
  limit p_limit;
$$;

revoke all on function public.list_tickets (
  int,
  int,
  timestamptz,
  uuid,
  text,
  text[],
  text[],
  uuid[],
  uuid[],
  uuid[],
  int[]
)
from
  public;

grant
execute on function public.list_tickets (
  int,
  int,
  timestamptz,
  uuid,
  text,
  text[],
  text[],
  uuid[],
  uuid[],
  uuid[],
  int[]
) to authenticated;
