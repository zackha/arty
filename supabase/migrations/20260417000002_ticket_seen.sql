begin;

-- Tracks which users have seen (read) each ticket, stored directly on the ticket row.
alter table public.tickets
add column if not exists seen jsonb not null default '[]'::jsonb;

-- Atomically marks a ticket as seen by a given user, updating seen_at each time.
create or replace function public.mark_ticket_seen (p_ticket_id uuid, p_user_id uuid) returns void language sql security definer
set
  search_path = public as $$
  update public.tickets
     set seen = (
       coalesce(
         (select jsonb_agg(elem)
            from jsonb_array_elements(seen) elem
           where (elem ->> 'user_id') <> p_user_id::text),
         '[]'::jsonb
       )
     ) || jsonb_build_array(jsonb_build_object('user_id', p_user_id::text, 'seen_at', now()))
   where id = p_ticket_id;
$$;

grant
execute on function public.mark_ticket_seen (uuid, uuid) to service_role;

-- Resets seen to only the actor (e.g. after a new comment), making the ticket
-- unread for everyone else.
create or replace function public.reset_ticket_seen (p_ticket_id uuid, p_actor_id uuid) returns void language sql security definer
set
  search_path = public as $$
  update public.tickets
     set seen = jsonb_build_array(jsonb_build_object('user_id', p_actor_id::text, 'seen_at', now()))
   where id = p_ticket_id;
$$;

grant
execute on function public.reset_ticket_seen (uuid, uuid) to service_role;

commit;
