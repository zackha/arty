begin;

-- Ticket notifications reach a person's open desktop apps on the private Realtime channel notify:<auth user id>.
-- Only that person may listen; the server sends with the service role, so no one else can post to it.
create policy notify_channel_receive on realtime.messages for
select
  to authenticated using (
    realtime.messages.extension = 'broadcast'
    and realtime.topic () = 'notify:' || auth.uid ()::text
  );

commit;
