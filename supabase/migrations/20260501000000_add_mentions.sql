begin;

-- 1. ticket_events CHECK constraint'e 'mentioned' type'ı ekle
alter table public.ticket_events
  drop constraint ticket_events_type_check;

alter table public.ticket_events
  add constraint ticket_events_type_check check (
    type = any (
      array[
        'comment'::text,
        'comment_updated'::text,
        'updated'::text,
        'priority_changed'::text,
        'assignee_changed'::text,
        'status_changed'::text,
        'mentioned'::text
      ]
    )
  );

-- 2. delete_ticket_comment — silinince mention event'lerini de temizle
create or replace function public.delete_ticket_comment (p_ticket_id uuid, p_comment_id uuid) returns table (storage_path text) language plpgsql security definer
set search_path = public as $$
declare
  v_auth_uid  uuid := auth.uid();
  v_org_id    uuid := public.get_current_org_id();
  v_now       timestamptz := now();
  v_author_id uuid;
begin
  if v_auth_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org_id is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.tickets t
    where t.org_id = v_org_id and t.id = p_ticket_id
  ) then
    raise exception 'Ticket not found' using errcode = 'P0002';
  end if;

  if not public.can_access_ticket(p_ticket_id) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  select c.author_id into v_author_id
  from public.ticket_comments c
  where c.org_id = v_org_id
    and c.ticket_id = p_ticket_id
    and c.id = p_comment_id;

  if not found then
    raise exception 'Comment not found' using errcode = 'P0002';
  end if;

  if v_author_id is distinct from v_auth_uid then
    raise exception 'Forbidden' using errcode = '42501';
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
    and (payload ->> 'commentId') = p_comment_id::text;

  -- Mention event'lerini de temizle
  delete from public.ticket_events
  where org_id = v_org_id
    and ticket_id = p_ticket_id
    and type = 'mentioned'
    and (payload ->> 'commentId') = p_comment_id::text;

  update public.tickets
  set updated_at = v_now
  where org_id = v_org_id and id = p_ticket_id;
end;
$$;

-- 3. create_ticket_comment — p_mention_ids parametresi ekle
revoke all on function public.create_ticket_comment (uuid, text) from public;

drop function if exists public.create_ticket_comment (uuid, text);

create or replace function public.create_ticket_comment (
  p_ticket_id   uuid,
  p_body        text,
  p_mention_ids uuid[] default '{}'
) returns uuid language plpgsql security definer
set search_path = public as $$
declare
  v_auth_uid   uuid := auth.uid();
  v_org_id     uuid := public.get_current_org_id();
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
    select 1 from public.tickets t
    where t.org_id = v_org_id and t.id = p_ticket_id
  ) then
    raise exception 'Ticket not found' using errcode = 'P0002';
  end if;

  if not public.can_access_ticket(p_ticket_id) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  insert into public.ticket_comments (org_id, ticket_id, author_id, body)
  values (v_org_id, p_ticket_id, v_auth_uid, btrim(p_body))
  returning id into v_comment_id;

  -- Mention event'lerini kaydet (kendini mention etme)
  insert into public.ticket_events (org_id, ticket_id, actor_id, type, payload)
  select v_org_id, p_ticket_id, v_auth_uid, 'mentioned',
         jsonb_build_object('mentionedUserId', mention_id::text, 'commentId', v_comment_id::text)
  from unnest(p_mention_ids) as mention_id
  where mention_id <> v_auth_uid;

  update public.tickets
  set updated_at = now()
  where org_id = v_org_id and id = p_ticket_id;

  return v_comment_id;
end;
$$;

revoke all on function public.create_ticket_comment (uuid, text, uuid[]) from public;

grant execute on function public.create_ticket_comment (uuid, text, uuid[]) to authenticated;

-- 3. update_ticket_comment — p_mention_ids parametresi ekle
revoke all on function public.update_ticket_comment (uuid, uuid, text) from public;

drop function if exists public.update_ticket_comment (uuid, uuid, text);

create or replace function public.update_ticket_comment (
  p_ticket_id   uuid,
  p_comment_id  uuid,
  p_body        text,
  p_mention_ids uuid[] default null
) returns void language plpgsql security definer
set search_path = public as $$
declare
  v_auth_uid    uuid := auth.uid();
  v_org_id      uuid := public.get_current_org_id();
  v_old_body    text;
  v_author_id   uuid;
  v_updated_at  timestamptz := now();
  v_ticket_found boolean;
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

  select exists (
    select 1 from public.tickets t
    where t.org_id = v_org_id and t.id = p_ticket_id
  ) into v_ticket_found;

  if not v_ticket_found then
    raise exception 'Ticket not found' using errcode = 'P0002';
  end if;

  if not public.can_access_ticket(p_ticket_id) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  select c.body, c.author_id
  into v_old_body, v_author_id
  from public.ticket_comments c
  where c.org_id = v_org_id
    and c.ticket_id = p_ticket_id
    and c.id = p_comment_id;

  if not found then
    raise exception 'Comment not found' using errcode = 'P0002';
  end if;

  if v_author_id is distinct from v_auth_uid then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  update public.ticket_comments
  set body = btrim(p_body), updated_at = v_updated_at
  where org_id = v_org_id and ticket_id = p_ticket_id and id = p_comment_id;

  insert into public.ticket_events (org_id, ticket_id, actor_id, type, payload, created_at)
  values (
    v_org_id, p_ticket_id, v_auth_uid, 'comment_updated',
    jsonb_build_object('commentId', p_comment_id, 'from', v_old_body, 'updatedAt', v_updated_at),
    v_updated_at
  );

  -- Eski mention event'lerini sil, yenilerini ekle (null gelirse dokunma)
  if p_mention_ids is not null then
    delete from public.ticket_events
    where org_id = v_org_id
      and ticket_id = p_ticket_id
      and type = 'mentioned'
      and (payload ->> 'commentId') = p_comment_id::text;

    insert into public.ticket_events (org_id, ticket_id, actor_id, type, payload)
    select v_org_id, p_ticket_id, v_auth_uid, 'mentioned',
           jsonb_build_object('mentionedUserId', mention_id::text, 'commentId', p_comment_id::text)
    from unnest(p_mention_ids) as mention_id
    where mention_id <> v_auth_uid;
  end if;

  update public.tickets
  set updated_at = v_updated_at
  where org_id = v_org_id and id = p_ticket_id;
end;
$$;

revoke all on function public.update_ticket_comment (uuid, uuid, text, uuid[]) from public;

grant execute on function public.update_ticket_comment (uuid, uuid, text, uuid[]) to authenticated;

-- 4. list_tickets — akıllı sıralama: mention+unread > unread > priority > updated_at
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
    -- İlk yükleme (cursor yok): akıllı sıralama; sonraki sayfalar: updated_at
    case when p_after_updated_at is null then
      case when exists (
        select 1 from public.ticket_events te
        where te.ticket_id = t.id
          and te.org_id = t.org_id
          and te.type = 'mentioned'
          and (te.payload ->> 'mentionedUserId') = auth.uid()::text
          and te.created_at > coalesce(
            (select (e ->> 'seen_at')::timestamptz
             from jsonb_array_elements(t.seen) e
             where (e ->> 'user_id') = auth.uid()::text
             limit 1),
            '-infinity'::timestamptz
          )
      ) then 0 else 1 end
    else 0 end,
    case when p_after_updated_at is null then
      case when t.assigned_to = auth.uid()
        and not exists (
          select 1 from jsonb_array_elements(t.seen) e
          where (e ->> 'user_id') = auth.uid()::text
        ) then 0 else 1 end
    else 0 end,
    case when p_after_updated_at is null then
      case t.priority
        when 'urgent' then 0
        when 'high'   then 1
        when 'medium' then 2
        when 'low'    then 3
        else 4
      end
    else 0 end,
    t.updated_at desc,
    t.id desc
  limit p_limit;
$$;

revoke all on function public.list_tickets (int, timestamptz, uuid, text, text[], text[], boolean, uuid[], uuid[], uuid[]) from public;

grant execute on function public.list_tickets (int, timestamptz, uuid, text, text[], text[], boolean, uuid[], uuid[], uuid[]) to authenticated;

commit;
