begin;

create or replace function public.list_notes () returns table (
  id uuid,
  body text,
  color text,
  updated_at timestamptz
) language sql stable security definer
set
  search_path = public as $$
  select id, body, color, updated_at
  from public.notes
  where org_id = public.get_current_org_id()
    and user_id = auth.uid()
  order by created_at desc;
$$;

create or replace function public.create_note (p_body text, p_color text default '#d6d6d8') returns table (
  id uuid,
  body text,
  color text,
  updated_at timestamptz
) language plpgsql security definer
set
  search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if nullif(btrim(p_body), '') is null then
    raise exception 'Body is required' using errcode = '23514';
  end if;

  return query
  insert into public.notes (org_id, user_id, body, color)
  values (public.get_current_org_id(), auth.uid(), btrim(p_body), coalesce(nullif(btrim(p_color), ''), '#d6d6d8'))
  returning notes.id, notes.body, notes.color, notes.updated_at;
end;
$$;

create or replace function public.update_note (
  p_id uuid,
  p_body text default null,
  p_color text default null
) returns table (
  id uuid,
  body text,
  color text,
  updated_at timestamptz
) language plpgsql security definer
set
  search_path = public as $$
begin
  return query
  update public.notes
  set
    body  = coalesce(p_body,  notes.body),
    color = coalesce(p_color, notes.color)
  where notes.id      = p_id
    and notes.org_id  = public.get_current_org_id()
    and notes.user_id = auth.uid()
  returning notes.id, notes.body, notes.color, notes.updated_at;

  if not found then
    raise exception 'Note not found' using errcode = '42704';
  end if;
end;
$$;

create or replace function public.delete_note (p_id uuid) returns void language plpgsql security definer
set
  search_path = public as $$
begin
  delete from public.notes
  where id      = p_id
    and org_id  = public.get_current_org_id()
    and user_id = auth.uid();

  if not found then
    raise exception 'Note not found' using errcode = '42704';
  end if;
end;
$$;

commit;
