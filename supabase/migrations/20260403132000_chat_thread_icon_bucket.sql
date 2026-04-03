begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chat-thread-icons', 'chat-thread-icons', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update
set
  name = excluded.name,
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy storage_chat_thread_icons_read_public
on storage.objects
for select
to public
using (bucket_id = 'chat-thread-icons');

create policy storage_chat_thread_icons_insert_org
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'chat-thread-icons'
  and split_part(name, '/', 1) = coalesce(public.current_org_id()::text, '')
);

create policy storage_chat_thread_icons_update_org
on storage.objects
for update
to authenticated
using (
  bucket_id = 'chat-thread-icons'
  and split_part(name, '/', 1) = coalesce(public.current_org_id()::text, '')
)
with check (
  bucket_id = 'chat-thread-icons'
  and split_part(name, '/', 1) = coalesce(public.current_org_id()::text, '')
);

create policy storage_chat_thread_icons_delete_org
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'chat-thread-icons'
  and split_part(name, '/', 1) = coalesce(public.current_org_id()::text, '')
);

commit;