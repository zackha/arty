begin;

create index if not exists idx_ticket_attachments_org_uploader
  on public.ticket_attachments (org_id, uploader_id);

create index if not exists idx_ticket_comment_attachments_org_uploader
  on public.ticket_comment_attachments (org_id, uploader_id);

create or replace function public.storage_delete_object(p_bucket text, p_object_path text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_object_path text := nullif(btrim(p_object_path), '');
begin
  if v_object_path is null then
    return;
  end if;

  delete from storage.objects
  where bucket_id = p_bucket
    and name = v_object_path;
end;
$$;

create or replace function public.storage_delete_prefix(p_bucket text, p_prefix text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prefix text := nullif(btrim(p_prefix), '');
begin
  if v_prefix is null then
    return;
  end if;

  delete from storage.objects
  where bucket_id = p_bucket
    and name like v_prefix || '%';
end;
$$;

create or replace function public.cleanup_ticket_attachment_storage_on_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.storage_delete_object('ticket-attachments', old.path);
  return old;
end;
$$;

drop trigger if exists cleanup_ticket_attachment_storage_on_delete on public.ticket_attachments;
create trigger cleanup_ticket_attachment_storage_on_delete
after delete on public.ticket_attachments
for each row execute function public.cleanup_ticket_attachment_storage_on_delete();

create or replace function public.cleanup_ticket_comment_attachment_storage_on_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.storage_delete_object('ticket-attachments', old.path);
  return old;
end;
$$;

drop trigger if exists cleanup_ticket_comment_attachment_storage_on_delete on public.ticket_comment_attachments;
create trigger cleanup_ticket_comment_attachment_storage_on_delete
after delete on public.ticket_comment_attachments
for each row execute function public.cleanup_ticket_comment_attachment_storage_on_delete();

create or replace function public.cleanup_ticket_storage_on_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.storage_delete_prefix('ticket-attachments', 'tickets/' || old.id::text || '/');
  return old;
end;
$$;

drop trigger if exists cleanup_ticket_storage_on_delete on public.tickets;
create trigger cleanup_ticket_storage_on_delete
after delete on public.tickets
for each row execute function public.cleanup_ticket_storage_on_delete();

create or replace function public.cleanup_user_storage_on_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.ticket_comment_attachments
  where org_id = old.org_id
    and uploader_id = old.auth_user_id;

  delete from public.ticket_attachments
  where org_id = old.org_id
    and uploader_id = old.auth_user_id;

  perform public.storage_delete_object('user-avatars', old.avatar_path);
  perform public.storage_delete_prefix('user-avatars', old.org_id::text || '/' || old.auth_user_id::text || '/');

  return old;
end;
$$;

drop trigger if exists cleanup_user_storage_on_delete on public.users;
create trigger cleanup_user_storage_on_delete
before delete on public.users
for each row execute function public.cleanup_user_storage_on_delete();

create or replace function public.cleanup_organization_storage_on_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.storage_delete_object('org-logos', old.logo_path);
  perform public.storage_delete_prefix('org-logos', old.id::text || '/');
  perform public.storage_delete_prefix('user-avatars', old.id::text || '/');

  return old;
end;
$$;

drop trigger if exists cleanup_organization_storage_on_delete on public.organizations;
create trigger cleanup_organization_storage_on_delete
before delete on public.organizations
for each row execute function public.cleanup_organization_storage_on_delete();

revoke all on function public.storage_delete_object(text, text) from public;
revoke all on function public.storage_delete_prefix(text, text) from public;
revoke all on function public.cleanup_ticket_attachment_storage_on_delete() from public;
revoke all on function public.cleanup_ticket_comment_attachment_storage_on_delete() from public;
revoke all on function public.cleanup_ticket_storage_on_delete() from public;
revoke all on function public.cleanup_user_storage_on_delete() from public;
revoke all on function public.cleanup_organization_storage_on_delete() from public;

commit;
