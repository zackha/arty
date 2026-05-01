begin;

-- list_tickets — sıralama: sadece updated_at desc (en güncel talep her zaman en başta)
drop function if exists public.list_tickets (int, timestamptz, uuid, text, text[], text[], boolean, uuid[], uuid[], uuid[]);

create or replace function public.list_tickets (
  p_limit              int default 30,
  p_after_updated_at   timestamptz default null,
  p_after_id           uuid default null,
  p_search             text default null,
  p_statuses           text[] default null,
  p_priorities         text[] default null,
  p_unread_only        boolean default false,
  p_creator_ids        uuid[] default null,
  p_assignee_ids       uuid[] default null,
  p_team_ids           uuid[] default null
) returns table (
  id               uuid,
  number           int,
  title            text,
  description      text,
  priority         text,
  status           text,
  created_at       timestamptz,
  updated_at       timestamptz,
  created_by       uuid,
  assigned_to      uuid,
  comment_count    int,
  attachment_count int,
  is_unread        boolean,
  created_by_user  jsonb,
  assigned_to_user jsonb
) language sql stable security definer
set search_path = public as $$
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
    t.comment_count,
    t.attachment_count,
    not exists (
      select 1 from jsonb_array_elements(t.seen) e
      where (e ->> 'user_id') = auth.uid()::text
    ) as is_unread,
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
      where u.org_id = public.get_current_org_id()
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
      where u.org_id = public.get_current_org_id()
        and u.auth_user_id = t.assigned_to
    ) as assigned_to_user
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
    and (p_after_updated_at is null or (t.updated_at, t.id) < (p_after_updated_at, p_after_id))
    and (p_search is null
      or t.title ilike '%' || p_search || '%'
      or coalesce(t.description, '') ilike '%' || p_search || '%'
      or exists (
        select 1 from public.users u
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
    and (not p_unread_only or not exists (
      select 1 from jsonb_array_elements(t.seen) e
      where (e ->> 'user_id') = auth.uid()::text
    ))
    and (p_creator_ids is null or t.created_by = any(p_creator_ids))
    and (p_assignee_ids is null or t.assigned_to = any(p_assignee_ids))
    and (p_team_ids is null or exists (
      select 1 from public.team_assignments ta
      where ta.team_id = any(p_team_ids)
        and ta.user_id = t.assigned_to
        and ta.org_id = public.get_current_org_id()
    ))
  order by
    t.updated_at desc,
    t.id desc
  limit p_limit;
$$;

revoke all on function public.list_tickets (int, timestamptz, uuid, text, text[], text[], boolean, uuid[], uuid[], uuid[]) from public;

grant execute on function public.list_tickets (int, timestamptz, uuid, text, text[], text[], boolean, uuid[], uuid[], uuid[]) to authenticated;

commit;
