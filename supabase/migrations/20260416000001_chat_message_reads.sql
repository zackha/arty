-- Add read_by column to chat_messages to track which users have read each message and when.
alter table public.chat_messages
add column read_by jsonb not null default '[]'::jsonb;

-- Marks all messages in a thread as read for the calling user and updates last_read_at.
create or replace function public.mark_chat_thread_read (p_thread_id uuid) returns void language plpgsql security definer
set
  search_path = public as $$
declare
  v_uid    uuid := auth.uid();
  v_org_id uuid := public.get_current_org_id();
  v_now    timestamptz := now();
begin
  if v_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;
  if v_org_id is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;
  if not public.is_thread_participant(p_thread_id) then
    raise exception 'Not a participant' using errcode = '42501';
  end if;

  update public.chat_participants
    set last_read_at = v_now
    where org_id = v_org_id and thread_id = p_thread_id and user_id = v_uid;

  update public.chat_messages
    set read_by = read_by || jsonb_build_array(jsonb_build_object('user_id', v_uid, 'read_at', v_now))
    where org_id = v_org_id
      and thread_id = p_thread_id
      and author_id <> v_uid
      and not (read_by @> jsonb_build_array(jsonb_build_object('user_id', v_uid)));
end;
$$;

grant
execute on function public.mark_chat_thread_read (uuid) to authenticated;
