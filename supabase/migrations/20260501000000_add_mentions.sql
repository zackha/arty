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
set
  search_path = public as $$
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
revoke all on function public.create_ticket_comment (uuid, text)
from
  public;

drop function if exists public.create_ticket_comment (uuid, text);

create or replace function public.create_ticket_comment (
  p_ticket_id uuid,
  p_body text,
  p_mention_ids uuid[] default '{}'
) returns uuid language plpgsql security definer
set
  search_path = public as $$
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

revoke all on function public.create_ticket_comment (uuid, text, uuid[])
from
  public;

grant
execute on function public.create_ticket_comment (uuid, text, uuid[]) to authenticated;

-- 3. update_ticket_comment — p_mention_ids parametresi ekle
revoke all on function public.update_ticket_comment (uuid, uuid, text)
from
  public;

drop function if exists public.update_ticket_comment (uuid, uuid, text);

create or replace function public.update_ticket_comment (
  p_ticket_id uuid,
  p_comment_id uuid,
  p_body text,
  p_mention_ids uuid[] default null
) returns void language plpgsql security definer
set
  search_path = public as $$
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

revoke all on function public.update_ticket_comment (uuid, uuid, text, uuid[])
from
  public;

grant
execute on function public.update_ticket_comment (uuid, uuid, text, uuid[]) to authenticated;

commit;
