begin;

-- 1. Token sahibini sakla — TO bulunamazsa fallback olarak kullanılır
alter table public.organizations
add column inbound_token_user_id uuid references auth.users (id) on delete set null;

-- 2. create_ticket_inbound: TO bulunamazsa token sahibine düşür
create or replace function public.create_ticket_inbound (
  p_token text,
  p_from_email text,
  p_to_email text,
  p_title text,
  p_description text
) returns uuid language plpgsql security definer
set
  search_path = public as $$
declare
  v_org_id uuid;
  v_token_user_id uuid;
  v_from_uid uuid;
  v_to_uid uuid;
  v_creator_uid uuid;
  v_number bigint;
  v_ticket_id uuid;
begin
  select id, inbound_token_user_id
  into v_org_id, v_token_user_id
  from public.organizations
  where inbound_email_token = p_token;

  if v_org_id is null then
    raise exception 'Invalid token' using errcode = '28000';
  end if;

  -- Assignee: TO adresini ara, yoksa token sahibine düşür
  select auth_user_id into v_to_uid
  from public.users
  where org_id = v_org_id and lower(email) = lower(p_to_email);

  v_to_uid := coalesce(v_to_uid, v_token_user_id);

  if v_to_uid is null then
    raise exception 'Assignee not found' using errcode = '23503';
  end if;

  -- Creator: FROM adresini ara, yoksa assignee olur
  select auth_user_id into v_from_uid
  from public.users
  where org_id = v_org_id and lower(email) = lower(p_from_email);

  v_creator_uid := coalesce(v_from_uid, v_to_uid);

  perform pg_advisory_xact_lock(hashtextextended(v_org_id::text, 0));

  select coalesce(max(t.number), 0) + 1
  into v_number
  from public.tickets t
  where t.org_id = v_org_id;

  insert into public.tickets (
    org_id, number, created_by, assigned_to,
    title, description, priority, status, created_at, updated_at
  ) values (
    v_org_id, v_number, v_creator_uid, v_to_uid,
    btrim(p_title), btrim(p_description), 'medium', 'open', now(), now()
  ) returning id into v_ticket_id;

  return v_ticket_id;
end;
$$;

commit;
