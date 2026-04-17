begin;

-- update_ticket: atomically patch ticket fields and emit change events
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
  v_auth_uid uuid        := auth.uid();
  v_org_id   uuid        := public.get_current_org_id();
  v_old      record;
  v_now      timestamptz := now();
  v_ev       text[]      := '{}';
  v_upd      jsonb       := '{}'::jsonb;
begin
  if v_auth_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org_id is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.tickets t where t.org_id = v_org_id and t.id = p_ticket_id
  ) then
    raise exception 'Ticket not found' using errcode = 'P0002';
  end if;

  if not public.can_access_ticket(p_ticket_id) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  select t.number, t.title, t.description, t.priority, t.status, t.assigned_to, t.created_by
  into v_old
  from public.tickets t
  where t.org_id = v_org_id and t.id = p_ticket_id;

  if p_assigned_to is not null and not exists (
    select 1 from public.users u where u.org_id = v_org_id and u.auth_user_id = p_assigned_to
  ) then
    raise exception 'Assigned user not in your organization' using errcode = '23503';
  end if;

  update public.tickets set
    title       = coalesce(p_title,       title),
    description = coalesce(p_description, description),
    priority    = coalesce(p_priority,    priority),
    status      = coalesce(p_status,      status),
    assigned_to = coalesce(p_assigned_to, assigned_to),
    updated_at  = v_now
  where org_id = v_org_id and id = p_ticket_id;

  if p_priority is not null and p_priority <> v_old.priority then
    v_ev := v_ev || 'priority_changed'::text;
    insert into public.ticket_events (org_id, ticket_id, actor_id, type, payload, created_at)
    values (v_org_id, p_ticket_id, v_auth_uid, 'priority_changed',
            jsonb_build_object('from', v_old.priority, 'to', p_priority), v_now);
  end if;

  if p_status is not null and p_status <> v_old.status then
    v_ev := v_ev || 'status_changed'::text;
    insert into public.ticket_events (org_id, ticket_id, actor_id, type, payload, created_at)
    values (v_org_id, p_ticket_id, v_auth_uid, 'status_changed',
            jsonb_build_object('from', v_old.status, 'to', p_status), v_now);
  end if;

  if p_assigned_to is not null and p_assigned_to <> v_old.assigned_to then
    v_ev := v_ev || 'assignee_changed'::text;
    insert into public.ticket_events (org_id, ticket_id, actor_id, type, payload, created_at)
    values (v_org_id, p_ticket_id, v_auth_uid, 'assignee_changed',
            jsonb_build_object('from', v_old.assigned_to, 'to', p_assigned_to), v_now);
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
  select v_old.number, v_old.title, v_old.description, v_old.priority,
         v_old.status, v_old.assigned_to, v_old.created_by, v_ev;
end;
$$;

-- create_ticket_comment: atomically insert comment and touch ticket updated_at
create or replace function public.create_ticket_comment (p_ticket_id uuid, p_body text) returns uuid language plpgsql security definer
set
  search_path = public as $$
declare
  v_auth_uid   uuid        := auth.uid();
  v_org_id     uuid        := public.get_current_org_id();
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
    select 1 from public.tickets t where t.org_id = v_org_id and t.id = p_ticket_id
  ) then
    raise exception 'Ticket not found' using errcode = 'P0002';
  end if;

  if not public.can_access_ticket(p_ticket_id) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  insert into public.ticket_comments (org_id, ticket_id, author_id, body)
  values (v_org_id, p_ticket_id, v_auth_uid, btrim(p_body))
  returning id into v_comment_id;

  update public.tickets set updated_at = now()
  where org_id = v_org_id and id = p_ticket_id;

  return v_comment_id;
end;
$$;

-- delete_ticket_comment: collect storage paths, then atomically delete comment + orphan events + touch ticket
create or replace function public.delete_ticket_comment (p_ticket_id uuid, p_comment_id uuid) returns table (storage_path text) language plpgsql security definer
set
  search_path = public as $$
declare
  v_auth_uid uuid        := auth.uid();
  v_org_id   uuid        := public.get_current_org_id();
  v_now      timestamptz := now();
begin
  if v_auth_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org_id is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.tickets t where t.org_id = v_org_id and t.id = p_ticket_id
  ) then
    raise exception 'Ticket not found' using errcode = 'P0002';
  end if;

  if not public.can_access_ticket(p_ticket_id) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.ticket_comments c
    where c.org_id = v_org_id and c.ticket_id = p_ticket_id and c.id = p_comment_id
  ) then
    raise exception 'Comment not found' using errcode = 'P0002';
  end if;

  -- collect paths before cascade delete
  return query
  select ca.path
  from public.ticket_comment_attachments ca
  where ca.org_id = v_org_id and ca.ticket_id = p_ticket_id and ca.comment_id = p_comment_id;

  -- cascade deletes ticket_comment_attachments
  delete from public.ticket_comments
  where org_id = v_org_id and ticket_id = p_ticket_id and id = p_comment_id;

  -- ticket_events has no FK to ticket_comments, so clean up orphan events manually
  delete from public.ticket_events
  where org_id = v_org_id and ticket_id = p_ticket_id
    and type = 'comment_updated'
    and payload ->>'commentId' = p_comment_id::text;

  update public.tickets set updated_at = v_now
  where org_id = v_org_id and id = p_ticket_id;
end;
$$;

-- delete_ticket: collect storage paths, then delete ticket (cascade handles all child rows)
create or replace function public.delete_ticket (p_ticket_id uuid) returns table (storage_path text) language plpgsql security definer
set
  search_path = public as $$
declare
  v_auth_uid uuid := auth.uid();
  v_org_id   uuid := public.get_current_org_id();
begin
  if v_auth_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org_id is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.tickets t where t.org_id = v_org_id and t.id = p_ticket_id
  ) then
    raise exception 'Ticket not found' using errcode = 'P0002';
  end if;

  if not public.can_access_ticket(p_ticket_id) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  -- collect all attachment paths before cascade delete
  return query
  select ta.path from public.ticket_attachments ta
  where ta.org_id = v_org_id and ta.ticket_id = p_ticket_id
  union all
  select ca.path from public.ticket_comment_attachments ca
  where ca.org_id = v_org_id and ca.ticket_id = p_ticket_id;

  -- cascade deletes: ticket_comments, ticket_events, ticket_attachments, ticket_comment_attachments
  delete from public.tickets
  where org_id = v_org_id and id = p_ticket_id;
end;
$$;

revoke all on function public.update_ticket (uuid, text, text, text, text, uuid)
from
  public;

revoke all on function public.create_ticket_comment (uuid, text)
from
  public;

revoke all on function public.delete_ticket_comment (uuid, uuid)
from
  public;

revoke all on function public.delete_ticket (uuid)
from
  public;

grant
execute on function public.update_ticket (uuid, text, text, text, text, uuid) to authenticated;

grant
execute on function public.create_ticket_comment (uuid, text) to authenticated;

grant
execute on function public.delete_ticket_comment (uuid, uuid) to authenticated;

grant
execute on function public.delete_ticket (uuid) to authenticated;

commit;
