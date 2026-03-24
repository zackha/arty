begin;

update storage.buckets
set public = false
where id = 'ticket-attachments';

drop policy if exists storage_ticket_attachments_read_public on storage.objects;

commit;