begin;

delete from public.ticket_events
where
  type = 'seen';

drop index if exists public.ticket_events_seen_unique;

drop function if exists public.mark_ticket_seen (uuid);

alter table public.ticket_events
drop constraint if exists ticket_events_type_check;

alter table public.ticket_events
add constraint ticket_events_type_check check (
  type = any (
    array[
      'comment'::text,
      'comment_updated'::text,
      'updated'::text,
      'priority_changed'::text,
      'assignee_changed'::text,
      'status_changed'::text
    ]
  )
);

commit;
