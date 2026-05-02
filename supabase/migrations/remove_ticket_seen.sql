-- Migration: remove ticket seen/unread tracking
-- Supabase Dashboard > SQL Editor'da bu dosyayı çalıştırın.

-- 1. seen kolonunu tickets tablosundan düşür
alter table public.tickets drop column if exists seen;

-- 2. Eski imzalı list_tickets fonksiyonunu düşür (imza değiştiği için OR REPLACE yetmez)
drop function if exists public.list_tickets(int, timestamptz, uuid, text, text[], text[], boolean, uuid[], uuid[], uuid[]);

-- 3. Yeni imzalı list_tickets'i oluştur (p_unread_only ve is_unread kaldırıldı)
create or replace function public.list_tickets (
  p_limit int default 30,
  p_after_updated_at timestamptz default null,
  p_after_id uuid default null,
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
  assigned_to_user jsonb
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
  order by t.updated_at desc, t.id desc
  limit p_limit;
$$;

-- 4. Yeni list_tickets imzasına grant ver
grant execute on function public.list_tickets(int, timestamptz, uuid, text, text[], text[], uuid[], uuid[], uuid[]) to authenticated;

-- 5. get_ticket'i güncelle (is_unread, seen_by ve mark_ticket_seen çağrısı kaldırıldı)
drop function if exists public.get_ticket(uuid);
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
  events jsonb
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
    ) as events
  from public.tickets t
  where t.org_id = v_org
    and t.id = p_ticket_id;
end;
$$;

-- 6. mark_ticket_seen ve reset_ticket_seen fonksiyonlarını düşür
drop function if exists public.mark_ticket_seen(uuid, uuid);
drop function if exists public.reset_ticket_seen(uuid, uuid);
