begin;

create or replace function public.storage_resolve_object_name(p_bucket text, p_object_path text)
returns text
language plpgsql
immutable
set search_path = public
as $$
declare
  v_value text := nullif(btrim(p_object_path), '');
  v_bucket_marker text := '/' || p_bucket || '/';
  v_marker_pos integer;
begin
  if v_value is null then
    return null;
  end if;

  -- Ignore query/hash if a full URL was stored.
  v_value := split_part(split_part(v_value, '?', 1), '#', 1);
  v_value := ltrim(v_value, '/');

  v_marker_pos := strpos(v_value, v_bucket_marker);

  if v_marker_pos > 0 then
    v_value := substr(v_value, v_marker_pos + char_length(v_bucket_marker));
  elsif split_part(v_value, '/', 1) = p_bucket then
    v_value := substr(v_value, char_length(p_bucket) + 2);
  end if;

  return nullif(btrim(v_value), '');
end;
$$;

create or replace function public.storage_delete_object(p_bucket text, p_object_path text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_object_path text := public.storage_resolve_object_name(p_bucket, p_object_path);
begin
  if v_object_path is null then
    return;
  end if;

  delete from storage.objects
  where bucket_id = p_bucket
    and name = v_object_path;
end;
$$;

create or replace function public.cleanup_organization_storage_on_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Remove exact avatar objects referenced by users in this org.
  delete from storage.objects so
  using public.users u
  where u.org_id = old.id
    and so.bucket_id = 'user-avatars'
    and so.name = public.storage_resolve_object_name('user-avatars', u.avatar_path);

  -- Remove exact attachment objects referenced by this org.
  delete from storage.objects so
  using (
    select path
    from public.ticket_attachments
    where org_id = old.id

    union

    select path
    from public.ticket_comment_attachments
    where org_id = old.id
  ) p
  where so.bucket_id = 'ticket-attachments'
    and so.name = public.storage_resolve_object_name('ticket-attachments', p.path);

  -- Remove attachment paths by ticket prefix as a final safety net.
  delete from storage.objects so
  using public.tickets t
  where t.org_id = old.id
    and so.bucket_id = 'ticket-attachments'
    and so.name like 'tickets/' || t.id::text || '/%';

  perform public.storage_delete_object('org-logos', old.logo_path);
  perform public.storage_delete_prefix('org-logos', old.id::text || '/');
  perform public.storage_delete_prefix('user-avatars', old.id::text || '/');

  return old;
end;
$$;

revoke all on function public.storage_resolve_object_name(text, text) from public;
revoke all on function public.storage_delete_object(text, text) from public;
revoke all on function public.cleanup_organization_storage_on_delete() from public;

commit;
