-- Atomic workspace RPCs
drop function if exists public.get_me ();

drop function if exists public.get_workspace ();

drop function if exists public.list_teams ();

drop function if exists public.create_team (text, uuid[], uuid[]);

drop function if exists public.update_team (uuid, text);

drop function if exists public.delete_team (uuid);

drop function if exists public.upsert_team_assignment (uuid, uuid, text);

drop function if exists public.remove_team_assignment (uuid, uuid, text);

-- ── get_me ───────────────────────────────────────────────────────────────────
-- Returns current user row joined with their organization in a single query.
create function public.get_me () returns table (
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
    case when o.id is not null then
      jsonb_build_object('id', o.id, 'name', o.name, 'logo_path', o.logo_path, 'created_at', o.created_at)
    end
  from public.users u
  left join public.organizations o on o.id = u.org_id
  where u.auth_user_id = auth.uid();
$$;

-- ── get_workspace ────────────────────────────────────────────────────────────
-- Returns organization + all org users in two sub-selects, zero round-trips.
create function public.get_workspace () returns table (organization jsonb, users jsonb) language sql stable security definer
set
  search_path = public as $$
  select
    (select jsonb_build_object('id', o.id, 'name', o.name, 'logo_path', o.logo_path, 'created_at', o.created_at)
     from public.organizations o where o.id = public.get_current_org_id()),
    coalesce(
      (select jsonb_agg(
          jsonb_build_object(
            'auth_user_id', u.auth_user_id,
            'first_name',   u.first_name,
            'last_name',    u.last_name,
            'email',        u.email,
            'role',         u.role,
            'avatar_path',  u.avatar_path,
            'description',  u.description,
            'last_seen_at', u.last_seen_at,
            'created_at',   u.created_at
          ) order by u.created_at
        )
        from public.users u where u.org_id = public.get_current_org_id()),
      '[]'::jsonb
    );
$$;

-- ── list_teams ───────────────────────────────────────────────────────────────
-- Returns all teams with their members and supervisors in a single query.
create function public.list_teams () returns table (
  id uuid,
  name text,
  created_at timestamptz,
  members jsonb,
  supervisors jsonb
) language sql stable security definer
set
  search_path = public as $$
  select
    t.id,
    t.name,
    t.created_at,
    coalesce(
      (select jsonb_agg(
          jsonb_build_object(
            'auth_user_id', u.auth_user_id,
            'first_name',   u.first_name,
            'last_name',    u.last_name,
            'email',        u.email,
            'role',         u.role,
            'avatar_path',  u.avatar_path,
            'description',  u.description,
            'last_seen_at', u.last_seen_at,
            'created_at',   u.created_at
          ) order by u.first_name
        )
        from public.team_assignments ta
        join public.users u on u.auth_user_id = ta.user_id and u.org_id = ta.org_id
        where ta.org_id = public.get_current_org_id()
          and ta.team_id = t.id and ta.relation = 'member'),
      '[]'::jsonb
    ) as members,
    coalesce(
      (select jsonb_agg(
          jsonb_build_object(
            'auth_user_id', u.auth_user_id,
            'first_name',   u.first_name,
            'last_name',    u.last_name,
            'email',        u.email,
            'role',         u.role,
            'avatar_path',  u.avatar_path,
            'description',  u.description,
            'last_seen_at', u.last_seen_at,
            'created_at',   u.created_at
          ) order by u.first_name
        )
        from public.team_assignments ta
        join public.users u on u.auth_user_id = ta.user_id and u.org_id = ta.org_id
        where ta.org_id = public.get_current_org_id()
          and ta.team_id = t.id and ta.relation = 'supervisor'),
      '[]'::jsonb
    ) as supervisors
  from public.teams t
  where t.org_id = public.get_current_org_id()
  order by t.created_at;
$$;

-- ── create_team ──────────────────────────────────────────────────────────────
-- Inserts team + assignments atomically; validates all user IDs belong to org.
create function public.create_team (
  p_name text,
  p_supervisor_ids uuid[] default '{}',
  p_member_ids uuid[] default '{}'
) returns uuid language plpgsql security definer
set
  search_path = public as $$
declare
  v_org  uuid := public.get_current_org_id();
  v_tid  uuid;
  v_all  uuid[];
begin
  if v_org is null then raise exception 'Invalid organization' using errcode = '42501'; end if;

  -- deduplicate
  p_supervisor_ids := array(select distinct unnest(p_supervisor_ids));
  p_member_ids     := array(select distinct unnest(p_member_ids));
  v_all            := array(select distinct unnest(p_supervisor_ids || p_member_ids));

  -- validate all referenced users belong to this org
  if array_length(v_all, 1) > 0 then
    if (select count(*) from public.users u where u.org_id = v_org and u.auth_user_id = any(v_all))
       <> array_length(v_all, 1) then
      raise exception 'Invalid user selection' using errcode = '22023';
    end if;
  end if;

  insert into public.teams (org_id, name) values (v_org, p_name) returning id into v_tid;

  if array_length(p_supervisor_ids, 1) > 0 then
    insert into public.team_assignments (org_id, team_id, user_id, relation)
    select v_org, v_tid, u, 'supervisor' from unnest(p_supervisor_ids) u
    on conflict do nothing;
  end if;

  if array_length(p_member_ids, 1) > 0 then
    insert into public.team_assignments (org_id, team_id, user_id, relation)
    select v_org, v_tid, u, 'member' from unnest(p_member_ids) u
    on conflict do nothing;
  end if;

  return v_tid;
end;
$$;

-- ── update_team ──────────────────────────────────────────────────────────────
create function public.update_team (p_team_id uuid, p_name text) returns void language plpgsql security definer
set
  search_path = public as $$
declare v_org uuid := public.get_current_org_id();
begin
  if not exists (select 1 from public.teams t where t.org_id = v_org and t.id = p_team_id) then
    raise exception 'Team not found' using errcode = 'P0002';
  end if;
  update public.teams set name = p_name where org_id = v_org and id = p_team_id;
end;
$$;

-- ── delete_team ──────────────────────────────────────────────────────────────
create function public.delete_team (p_team_id uuid) returns void language plpgsql security definer
set
  search_path = public as $$
declare v_org uuid := public.get_current_org_id();
begin
  if not exists (select 1 from public.teams t where t.org_id = v_org and t.id = p_team_id) then
    raise exception 'Team not found' using errcode = 'P0002';
  end if;
  delete from public.teams where org_id = v_org and id = p_team_id;
end;
$$;

-- ── upsert_team_assignment ───────────────────────────────────────────────────
create function public.upsert_team_assignment (p_team_id uuid, p_user_id uuid, p_relation text) returns void language plpgsql security definer
set
  search_path = public as $$
declare v_org uuid := public.get_current_org_id();
begin
  if p_relation not in ('member', 'supervisor') then
    raise exception 'Invalid relation' using errcode = '22023';
  end if;
  if not exists (select 1 from public.teams t where t.org_id = v_org and t.id = p_team_id) then
    raise exception 'Team not found' using errcode = 'P0002';
  end if;
  if not exists (select 1 from public.users u where u.org_id = v_org and u.auth_user_id = p_user_id) then
    raise exception 'User not found' using errcode = 'P0002';
  end if;
  insert into public.team_assignments (org_id, team_id, user_id, relation)
  values (v_org, p_team_id, p_user_id, p_relation)
  on conflict do nothing;
end;
$$;

-- ── remove_team_assignment ───────────────────────────────────────────────────
create function public.remove_team_assignment (p_team_id uuid, p_user_id uuid, p_relation text) returns void language plpgsql security definer
set
  search_path = public as $$
declare v_org uuid := public.get_current_org_id();
begin
  if p_relation not in ('member', 'supervisor') then
    raise exception 'Invalid relation' using errcode = '22023';
  end if;
  if not exists (select 1 from public.teams t where t.org_id = v_org and t.id = p_team_id) then
    raise exception 'Team not found' using errcode = 'P0002';
  end if;
  delete from public.team_assignments
  where org_id = v_org and team_id = p_team_id and user_id = p_user_id and relation = p_relation;
end;
$$;

-- Permissions
revoke all on function public.get_me ()
from
  public;

revoke all on function public.get_workspace ()
from
  public;

revoke all on function public.list_teams ()
from
  public;

revoke all on function public.create_team (text, uuid[], uuid[])
from
  public;

revoke all on function public.update_team (uuid, text)
from
  public;

revoke all on function public.delete_team (uuid)
from
  public;

revoke all on function public.upsert_team_assignment (uuid, uuid, text)
from
  public;

revoke all on function public.remove_team_assignment (uuid, uuid, text)
from
  public;

grant
execute on function public.get_me () to authenticated;

grant
execute on function public.get_workspace () to authenticated;

grant
execute on function public.list_teams () to authenticated;

grant
execute on function public.create_team (text, uuid[], uuid[]) to authenticated;

grant
execute on function public.update_team (uuid, text) to authenticated;

grant
execute on function public.delete_team (uuid) to authenticated;

grant
execute on function public.upsert_team_assignment (uuid, uuid, text) to authenticated;

grant
execute on function public.remove_team_assignment (uuid, uuid, text) to authenticated;
