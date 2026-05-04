-- Remove mention event infrastructure from ticket comment functions.
-- Mentions are now stored directly in comment body as [@ id="uuid" label="Name"],
-- making the denormalized ticket_events rows redundant.
-- Drop old signatures (different param count, CREATE OR REPLACE won't replace them)
drop function if exists public.create_ticket_comment (uuid, text, uuid[]);

drop function if exists public.update_ticket_comment (uuid, uuid, text, uuid[]);

create or replace function public.create_ticket_comment (p_ticket_id uuid, p_body text) returns uuid language plpgsql security definer
set
  search_path = public as $$
declare
  v_auth_uid uuid := auth.uid();
  v_org_id uuid := public.get_current_org_id();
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
    select 1
    from public.tickets t
    where t.org_id = v_org_id
      and t.id = p_ticket_id
  ) then
    raise exception 'Ticket not found' using errcode = 'P0002';
  end if;

  if not public.can_access_ticket(p_ticket_id) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  insert into public.ticket_comments (org_id, ticket_id, author_id, body)
  values (v_org_id, p_ticket_id, v_auth_uid, btrim(p_body))
  returning id into v_comment_id;

  update public.tickets
  set updated_at = now()
  where org_id = v_org_id
    and id = p_ticket_id;

  return v_comment_id;
end;
$$;

create or replace function public.update_ticket_comment (p_ticket_id uuid, p_comment_id uuid, p_body text) returns void language plpgsql security definer
set
  search_path = public as $$
declare
  v_auth_uid uuid := auth.uid();
  v_org_id uuid := public.get_current_org_id();
  v_old_body text;
  v_updated_at timestamptz := now();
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
    select 1
    from public.tickets t
    where t.org_id = v_org_id
      and t.id = p_ticket_id
  ) then
    raise exception 'Ticket not found' using errcode = 'P0002';
  end if;

  if not public.can_access_ticket(p_ticket_id) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  select c.body
  into v_old_body
  from public.ticket_comments c
  where c.org_id = v_org_id
    and c.ticket_id = p_ticket_id
    and c.id = p_comment_id;

  if not found then
    raise exception 'Comment not found' using errcode = 'P0002';
  end if;

  update public.ticket_comments
  set
    body = btrim(p_body),
    updated_at = v_updated_at
  where org_id = v_org_id
    and ticket_id = p_ticket_id
    and id = p_comment_id;

  insert into public.ticket_events (org_id, ticket_id, actor_id, type, payload, created_at)
  values (
    v_org_id,
    p_ticket_id,
    v_auth_uid,
    'comment_updated',
    jsonb_build_object('commentId', p_comment_id, 'from', v_old_body, 'updatedAt', v_updated_at),
    v_updated_at
  );

  update public.tickets
  set updated_at = v_updated_at
  where org_id = v_org_id
    and id = p_ticket_id;
end;
$$;

grant
execute on function public.create_ticket_comment (uuid, text) to authenticated;

grant
execute on function public.update_ticket_comment (uuid, uuid, text) to authenticated;

-- Clean up existing mentioned events (no longer needed)
delete from public.ticket_events
where
  type = 'mentioned';
