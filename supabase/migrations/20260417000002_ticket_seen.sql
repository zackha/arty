begin;

-- Tracks which users have seen (read) each ticket, stored directly on the ticket row.
alter table public.tickets
add column seen jsonb not null default '[]'::jsonb;

-- Atomically marks a ticket as seen by a given user (idempotent).
create or replace function public.mark_ticket_seen (p_ticket_id uuid, p_user_id uuid) returns void language sql security definer
set
  search_path = public as $$
  update public.tickets
     set seen = seen || jsonb_build_array(p_user_id::text)
   where id = p_ticket_id
     and not (seen @> jsonb_build_array(p_user_id::text));
$$;

grant
execute on function public.mark_ticket_seen (uuid, uuid) to service_role;

-- Resets seen to only the actor (e.g. after a new comment), making the ticket
-- unread for everyone else.
create or replace function public.reset_ticket_seen (p_ticket_id uuid, p_actor_id uuid) returns void language sql security definer
set
  search_path = public as $$
  update public.tickets
     set seen = jsonb_build_array(p_actor_id::text)
   where id = p_ticket_id;
$$;

grant
execute on function public.reset_ticket_seen (uuid, uuid) to service_role;

commit;
