begin;

-- add_ticket_attachments: insert one or more attachments for a ticket atomically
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

  if p_attachments is null or p_attachments = '[]'::jsonb then
    raise exception 'At least one attachment is required' using errcode = '23514';
  end if;

  if not exists (
    select 1 from public.tickets t where t.org_id = v_org_id and t.id = p_ticket_id
  ) then
    raise exception 'Ticket not found' using errcode = 'P0002';
  end if;

  if not public.can_access_ticket(p_ticket_id) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  if exists (
    select 1 from jsonb_array_elements(p_attachments) as elem
    where elem ->> 'path' is null or elem ->> 'path' = ''
      or elem ->> 'name' is null or elem ->> 'name' = ''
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
  returning
    ticket_attachments.id,
    ticket_attachments.path,
    ticket_attachments.name,
    ticket_attachments.size,
    ticket_attachments.mime,
    ticket_attachments.created_at,
    ticket_attachments.uploader_id;
end;
$$;

-- delete_ticket_attachment: delete a single ticket attachment and return its storage path
create or replace function public.delete_ticket_attachment (p_ticket_id uuid, p_attachment_id uuid) returns table (storage_path text) language plpgsql security definer
set
  search_path = public as $$
declare
  v_auth_uid uuid        := auth.uid();
  v_org_id   uuid        := public.get_current_org_id();
  v_path     text;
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

  select ta.path into v_path
  from public.ticket_attachments ta
  where ta.org_id = v_org_id and ta.ticket_id = p_ticket_id and ta.id = p_attachment_id;

  if v_path is null then
    raise exception 'Attachment not found' using errcode = 'P0002';
  end if;

  delete from public.ticket_attachments
  where org_id = v_org_id and ticket_id = p_ticket_id and id = p_attachment_id;

  return query select v_path;
end;
$$;

-- add_ticket_comment_attachments: insert one or more attachments for a comment atomically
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
  v_org_id   uuid := public.get_current_org_id();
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

  if exists (
    select 1 from jsonb_array_elements(p_attachments) as elem
    where elem ->> 'path' is null or elem ->> 'path' = ''
      or elem ->> 'name' is null or elem ->> 'name' = ''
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
  returning
    ticket_comment_attachments.id,
    ticket_comment_attachments.path,
    ticket_comment_attachments.name,
    ticket_comment_attachments.size,
    ticket_comment_attachments.mime;
end;
$$;

-- delete_ticket_comment_attachment: delete a comment attachment and return its storage path
create or replace function public.delete_ticket_comment_attachment (
  p_ticket_id uuid,
  p_comment_id uuid,
  p_attachment_id uuid
) returns table (storage_path text) language plpgsql security definer
set
  search_path = public as $$
declare
  v_auth_uid uuid := auth.uid();
  v_org_id   uuid := public.get_current_org_id();
  v_path     text;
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

  select ca.path into v_path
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

  return query select v_path;
end;
$$;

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

grant
execute on function public.add_ticket_attachments (uuid, jsonb) to authenticated;

grant
execute on function public.delete_ticket_attachment (uuid, uuid) to authenticated;

grant
execute on function public.add_ticket_comment_attachments (uuid, uuid, jsonb) to authenticated;

grant
execute on function public.delete_ticket_comment_attachment (uuid, uuid, uuid) to authenticated;

commit;
