-- Atomic chat RPC functions
drop function if exists public.create_chat_thread (uuid[], text, text);

drop function if exists public.send_chat_message (uuid, uuid, text, jsonb);

drop function if exists public.add_chat_participant (uuid, uuid);

drop function if exists public.remove_chat_participant (uuid, uuid);

-- Returns (thread_id, reused): output col named 'thread_id' to avoid ambiguity with table col 'id'
create function public.create_chat_thread (
  p_participant_ids uuid[],
  p_title text default null,
  p_icon_path text default null
) returns table (thread_id uuid, reused boolean) language plpgsql security definer
set
  search_path = public as $$
declare
  v_uid   uuid := auth.uid();
  v_org   uuid := public.get_current_org_id();
  v_tid   uuid;
  v_title text := nullif(btrim(coalesce(p_title, '')), '');
begin
  if v_uid is null then raise exception 'Unauthorized' using errcode = '28000'; end if;
  if v_org is null then raise exception 'Invalid organization' using errcode = '42501'; end if;
  if coalesce(array_length(p_participant_ids, 1), 0) < 1 then
    raise exception 'At least one participant required' using errcode = '22023';
  end if;

  if v_title is null and array_length(p_participant_ids, 1) = 1 then
    v_tid := (
      select t.id from public.chat_threads t
      where t.org_id = v_org and t.title is null
        and exists (select 1 from public.chat_participants cp where cp.org_id = v_org and cp.thread_id = t.id and cp.user_id = v_uid)
        and exists (select 1 from public.chat_participants cp where cp.org_id = v_org and cp.thread_id = t.id and cp.user_id = p_participant_ids[1])
        and (select count(*) from public.chat_participants cp where cp.org_id = v_org and cp.thread_id = t.id) = 2
      limit 1
    );
    if v_tid is not null then
      return query select v_tid, true;
      return;
    end if;
  end if;

  insert into public.chat_threads (org_id, created_by, title, icon_path)
  values (v_org, v_uid, v_title, p_icon_path)
  returning id into v_tid;

  insert into public.chat_participants (org_id, thread_id, user_id)
  select v_org, v_tid, u.auth_user_id
  from public.users u
  where u.org_id = v_org and (u.auth_user_id = v_uid or u.auth_user_id = any(p_participant_ids))
  on conflict do nothing;

  return query select v_tid, false;
end;
$$;

-- Uses v_now for created_at to sidestep RETURNING column ambiguity with output cols
create function public.send_chat_message (
  p_thread_id uuid,
  p_id uuid default null,
  p_body text default '',
  p_attachments jsonb default '[]'
) returns table (
  id uuid,
  author_id uuid,
  body text,
  created_at timestamptz,
  read_by jsonb
) language plpgsql security definer
set
  search_path = public as $$
declare
  v_uid uuid      := auth.uid();
  v_org uuid      := public.get_current_org_id();
  v_mid uuid      := coalesce(p_id, gen_random_uuid());
  v_now timestamptz := now();
begin
  if v_uid is null then raise exception 'Unauthorized' using errcode = '28000'; end if;
  if v_org is null then raise exception 'Invalid organization' using errcode = '42501'; end if;
  if not public.is_thread_participant(p_thread_id) then
    raise exception 'Not a participant' using errcode = '42501';
  end if;

  insert into public.chat_messages (id, org_id, thread_id, author_id, body, created_at)
  values (v_mid, v_org, p_thread_id, v_uid, p_body, v_now);

  if jsonb_array_length(coalesce(p_attachments, '[]')) > 0 then
    insert into public.chat_message_attachments (org_id, thread_id, message_id, uploader_id, path, name, size, mime)
    select v_org, p_thread_id, v_mid, v_uid,
      a->>'path', a->>'name', (a->>'size')::bigint, nullif(a->>'mime', '')
    from jsonb_array_elements(p_attachments) a;
  end if;

  update public.chat_threads
  set last_message_at = v_now
  where chat_threads.org_id = v_org and chat_threads.id = p_thread_id;

  return query select v_mid, v_uid, p_body, v_now, '[]'::jsonb;
end;
$$;

create function public.add_chat_participant (p_thread_id uuid, p_user_id uuid) returns void language plpgsql security definer
set
  search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_org uuid := public.get_current_org_id();
begin
  if v_uid is null then raise exception 'Unauthorized' using errcode = '28000'; end if;
  if v_org is null then raise exception 'Invalid organization' using errcode = '42501'; end if;
  if not public.is_thread_participant(p_thread_id) then
    raise exception 'Not a participant' using errcode = '42501';
  end if;
  if not exists (select 1 from public.chat_threads where org_id = v_org and id = p_thread_id and title is not null) then
    raise exception 'Cannot add participant to DM' using errcode = '22023';
  end if;
  if not exists (select 1 from public.users where org_id = v_org and auth_user_id = p_user_id) then
    raise exception 'User not in organization' using errcode = '42501';
  end if;

  insert into public.chat_participants (org_id, thread_id, user_id)
  values (v_org, p_thread_id, p_user_id)
  on conflict do nothing;
end;
$$;

create function public.remove_chat_participant (p_thread_id uuid, p_user_id uuid) returns table (
  thread_deleted boolean,
  icon_path text,
  attachment_paths text[]
) language plpgsql security definer
set
  search_path = public as $$
declare
  v_uid       uuid := auth.uid();
  v_org       uuid := public.get_current_org_id();
  v_remaining int;
  v_icon      text;
  v_paths     text[];
  v_new_owner uuid;
begin
  if v_uid is null then raise exception 'Unauthorized' using errcode = '28000'; end if;
  if v_org is null then raise exception 'Invalid organization' using errcode = '42501'; end if;
  if not public.is_thread_participant(p_thread_id) then
    raise exception 'Not a participant' using errcode = '42501';
  end if;
  if p_user_id <> v_uid then
    if not exists (select 1 from public.chat_threads where org_id = v_org and id = p_thread_id and created_by = v_uid) then
      raise exception 'Forbidden' using errcode = '42501';
    end if;
  end if;

  delete from public.chat_participants
  where org_id = v_org and thread_id = p_thread_id and user_id = p_user_id;

  v_remaining := (select count(*)::int from public.chat_participants where org_id = v_org and thread_id = p_thread_id);

  if v_remaining = 0 then
    v_icon  := (select t.icon_path from public.chat_threads t where t.org_id = v_org and t.id = p_thread_id);
    v_paths := (select array_agg(a.path) from public.chat_message_attachments a where a.org_id = v_org and a.thread_id = p_thread_id);
    delete from public.chat_threads where chat_threads.org_id = v_org and chat_threads.id = p_thread_id;
    return query select true, v_icon, v_paths;
  else
    if exists (select 1 from public.chat_threads where org_id = v_org and id = p_thread_id and created_by = p_user_id) then
      v_new_owner := (
        select cp.user_id from public.chat_participants cp
        where cp.org_id = v_org and cp.thread_id = p_thread_id
        order by cp.joined_at limit 1
      );
      update public.chat_threads set created_by = v_new_owner
      where chat_threads.org_id = v_org and chat_threads.id = p_thread_id;
    end if;
    return query select false, null::text, null::text[];
  end if;
end;
$$;

revoke all on function public.create_chat_thread (uuid[], text, text)
from
  public;

revoke all on function public.send_chat_message (uuid, uuid, text, jsonb)
from
  public;

revoke all on function public.add_chat_participant (uuid, uuid)
from
  public;

revoke all on function public.remove_chat_participant (uuid, uuid)
from
  public;

grant
execute on function public.create_chat_thread (uuid[], text, text) to authenticated;

grant
execute on function public.send_chat_message (uuid, uuid, text, jsonb) to authenticated;

grant
execute on function public.add_chat_participant (uuid, uuid) to authenticated;

grant
execute on function public.remove_chat_participant (uuid, uuid) to authenticated;
