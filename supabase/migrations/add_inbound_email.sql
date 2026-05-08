begin;

-- 1. organizations tablosuna inbound_email_token kolonu ekle
alter table public.organizations
add column inbound_email_token text unique;

-- 2. get_workspace: organization jsonb'ye token ekle
create or replace function public.get_workspace () returns table (organization jsonb, users jsonb) language sql stable security definer
set
  search_path = public as $$
  select
    (
      select jsonb_build_object(
        'id', o.id,
        'name', o.name,
        'logo_path', o.logo_path,
        'created_at', o.created_at,
        'inbound_email_token', o.inbound_email_token
      )
      from public.organizations o
      where o.id = public.get_current_org_id()
    ),
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'auth_user_id', u.auth_user_id,
            'first_name', u.first_name,
            'last_name', u.last_name,
            'email', u.email,
            'role', u.role,
            'avatar_path', u.avatar_path,
            'description', u.description,
            'last_seen_at', u.last_seen_at,
            'created_at', u.created_at
          ) order by u.created_at
        )
        from public.users u
        where u.org_id = public.get_current_org_id()
      ),
      '[]'::jsonb
    );
$$;

-- 3. get_me: organization jsonb'ye token ekle
drop function if exists public.get_me ();

create or replace function public.get_me () returns table (
  auth_user_id uuid,
  first_name text,
  last_name text,
  email text,
  role text,
  org_id uuid,
  avatar_path text,
  description text,
  last_seen_at timestamptz,
  assigned_ticket_notifications boolean,
  supervised_team_notifications jsonb,
  mention_notifications boolean,
  organization jsonb
) language sql stable security definer
set
  search_path = public as $$
  select
    u.auth_user_id,
    u.first_name,
    u.last_name,
    u.email,
    u.role,
    u.org_id,
    u.avatar_path,
    u.description,
    u.last_seen_at,
    u.assigned_ticket_notifications,
    u.supervised_team_notifications,
    u.mention_notifications,
    case
      when o.id is not null then
        jsonb_build_object(
          'id', o.id,
          'name', o.name,
          'logo_path', o.logo_path,
          'created_at', o.created_at,
          'inbound_email_token', o.inbound_email_token
        )
    end
  from public.users u
  left join public.organizations o on o.id = u.org_id
  where u.auth_user_id = auth.uid();
$$;

revoke all on function public.get_me ()
from
  public;

grant
execute on function public.get_me () to authenticated;

-- 4. create_ticket_inbound: service role ile çağrılır, auth.uid() gerektirmez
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
  v_from_uid uuid;
  v_to_uid uuid;
  v_creator_uid uuid;
  v_number bigint;
  v_ticket_id uuid;
begin
  select id into v_org_id
  from public.organizations
  where inbound_email_token = p_token;

  if v_org_id is null then
    raise exception 'Invalid token' using errcode = '28000';
  end if;

  -- Assignee zorunlu: TO adresi sistemde olmalı
  select auth_user_id into v_to_uid
  from public.users
  where org_id = v_org_id and lower(email) = lower(p_to_email);

  if v_to_uid is null then
    raise exception 'Assignee not found' using errcode = '23503';
  end if;

  -- Creator opsiyonel: FROM sistemde yoksa TO kişisi creator olur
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

revoke all on function public.create_ticket_inbound (text, text, text, text, text)
from
  public;

grant
execute on function public.create_ticket_inbound (text, text, text, text, text) to service_role;

commit;
