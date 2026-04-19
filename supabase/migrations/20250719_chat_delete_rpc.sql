-- Atomic delete RPCs for chat threads and messages
drop function if exists public.delete_chat_thread (uuid);

drop function if exists public.delete_chat_message (uuid, uuid);

-- delete_chat_thread: checks creator permission, collects storage paths, deletes thread atomically
create function public.delete_chat_thread (p_thread_id uuid) returns table (icon_path text, attachment_paths text[]) language plpgsql security definer
set
  search_path = public as $$
declare
  v_uid  uuid := auth.uid();
  v_org  uuid := public.get_current_org_id();
  v_icon text;
  v_paths text[];
begin
  if v_uid is null then raise exception 'Unauthorized' using errcode = '28000'; end if;
  if v_org is null then raise exception 'Invalid organization' using errcode = '42501'; end if;
  if not exists (
    select 1 from public.chat_threads t
    where t.org_id = v_org and t.id = p_thread_id and t.created_by = v_uid
  ) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  v_icon  := (select t.icon_path from public.chat_threads t where t.org_id = v_org and t.id = p_thread_id);
  v_paths := (select array_agg(a.path) from public.chat_message_attachments a where a.org_id = v_org and a.thread_id = p_thread_id);

  delete from public.chat_threads where chat_threads.org_id = v_org and chat_threads.id = p_thread_id;

  return query select v_icon, v_paths;
end; $$;

-- delete_chat_message: checks authorship, collects attachment paths, deletes message atomically
create function public.delete_chat_message (p_thread_id uuid, p_message_id uuid) returns table (attachment_paths text[]) language plpgsql security definer
set
  search_path = public as $$
declare
  v_uid  uuid := auth.uid();
  v_org  uuid := public.get_current_org_id();
  v_paths text[];
begin
  if v_uid is null then raise exception 'Unauthorized' using errcode = '28000'; end if;
  if v_org is null then raise exception 'Invalid organization' using errcode = '42501'; end if;
  if not public.is_thread_participant(p_thread_id) then
    raise exception 'Not a participant' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.chat_messages m
    where m.org_id = v_org and m.thread_id = p_thread_id and m.id = p_message_id and m.author_id = v_uid
  ) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  v_paths := (select array_agg(a.path) from public.chat_message_attachments a where a.org_id = v_org and a.thread_id = p_thread_id and a.message_id = p_message_id);

  delete from public.chat_messages where chat_messages.org_id = v_org and chat_messages.thread_id = p_thread_id and chat_messages.id = p_message_id;

  return query select v_paths;
end; $$;

revoke all on function public.delete_chat_thread (uuid)
from
  public;

revoke all on function public.delete_chat_message (uuid, uuid)
from
  public;

grant
execute on function public.delete_chat_thread (uuid) to authenticated;

grant
execute on function public.delete_chat_message (uuid, uuid) to authenticated;
