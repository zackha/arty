-- Fix mark_ticket_seen to also record seen events for ticket creators.
-- Previously, creators were skipped which meant their own tickets could never
-- be marked as read, causing them to always appear unread in the list.
-- The ticket_seen_by display in [id].get.ts already filters out the creator,
-- so adding a seen event for them does not affect the "viewed by" feature.
create or replace function public.mark_ticket_seen (p_ticket_id uuid) returns void language plpgsql security definer
set
  search_path = public as $$
declare
  v_auth_uid uuid := auth.uid();
  v_org_id uuid := public.get_current_org_id();
begin
  if v_auth_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org_id is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if not public.can_access_ticket(p_ticket_id) then
    raise exception 'Ticket not found' using errcode = '42501';
  end if;

  insert into public.ticket_events (org_id, ticket_id, actor_id, type, payload, created_at)
  values (v_org_id, p_ticket_id, v_auth_uid, 'seen', null, now())
  on conflict (org_id, ticket_id, actor_id)
  where
    type = 'seen'
  do update
  set
    created_at = excluded.created_at,
    payload = null;
end;
$$;
