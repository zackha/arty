-- Atomic RPC: returns messages with their attachment paths in a single query
drop function if exists public.list_chat_messages (uuid);

create function public.list_chat_messages (p_thread_id uuid) returns table (
  id uuid,
  author_id uuid,
  body text,
  created_at timestamptz,
  read_by jsonb,
  attachments jsonb
) language plpgsql security definer
set
  search_path = public as $$
declare
  v_org uuid := public.get_current_org_id();
begin
  if auth.uid() is null then raise exception 'Unauthorized' using errcode = '28000'; end if;
  if v_org is null then raise exception 'Invalid organization' using errcode = '42501'; end if;
  if not public.is_thread_participant(p_thread_id) then
    raise exception 'Not a participant' using errcode = '42501';
  end if;

  return query
    select
      m.id,
      m.author_id,
      m.body,
      m.created_at,
      m.read_by::jsonb,
      coalesce(
        (
          select jsonb_agg(
            jsonb_build_object(
              'id',   a.id,
              'path', a.path,
              'name', a.name,
              'size', a.size,
              'mime', a.mime
            ) order by a.created_at
          )
          from public.chat_message_attachments a
          where a.org_id = v_org and a.thread_id = p_thread_id and a.message_id = m.id
        ),
        '[]'::jsonb
      ) as attachments
    from public.chat_messages m
    where m.org_id = v_org and m.thread_id = p_thread_id
    order by m.created_at;
end; $$;

revoke all on function public.list_chat_messages (uuid)
from
  public;

grant
execute on function public.list_chat_messages (uuid) to authenticated;
