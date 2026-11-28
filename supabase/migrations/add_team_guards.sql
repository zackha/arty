-- Teams are changed by managers only, and everyone stays in the default team.
--
-- Managers only: the team functions are open to every signed-in person, and only the server checked for a manager, so
-- anyone could call them directly and, say, make themselves a team's supervisor to see its tickets. Each now checks,
-- as deactivate_org_user does.
--
-- The default team: a role change in a team is one step (adding someone in a role replaces the other), so two quick
-- changes can no longer leave a person in neither; nothing removes anyone from the default team; and everyone a past
-- role change dropped from it is put back.
create or replace function public.create_team (
  p_name text,
  p_supervisor_ids uuid[] default '{}',
  p_member_ids uuid[] default '{}'
) returns uuid language plpgsql security definer
set
  search_path = public as $$
declare
  v_org uuid := public.get_current_org_id();
  v_tid uuid;
  v_all uuid[];
begin
  if v_org is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if not public.is_current_user_manager() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  p_supervisor_ids := array(select distinct unnest(p_supervisor_ids));
  p_member_ids := array(select distinct unnest(p_member_ids));
  v_all := array(select distinct unnest(p_supervisor_ids || p_member_ids));

  if array_length(v_all, 1) > 0 then
    if (
      select count(*)
      from public.users u
      where u.org_id = v_org
        and u.auth_user_id = any (v_all)
    ) <> array_length(v_all, 1) then
      raise exception 'Invalid user selection' using errcode = '22023';
    end if;
  end if;

  insert into public.teams (org_id, name)
  values (v_org, p_name)
  returning id into v_tid;

  if array_length(p_supervisor_ids, 1) > 0 then
    insert into public.team_assignments (org_id, team_id, user_id, relation)
    select v_org, v_tid, user_id, 'supervisor'
    from unnest(p_supervisor_ids) as user_id
    on conflict do nothing;
  end if;

  if array_length(p_member_ids, 1) > 0 then
    insert into public.team_assignments (org_id, team_id, user_id, relation)
    select v_org, v_tid, user_id, 'member'
    from unnest(p_member_ids) as user_id
    on conflict do nothing;
  end if;

  return v_tid;
end;
$$;

create or replace function public.update_team (p_team_id uuid, p_name text) returns void language plpgsql security definer
set
  search_path = public as $$
declare
  v_org uuid := public.get_current_org_id();
begin
  if not public.is_current_user_manager() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.teams t
    where t.org_id = v_org
      and t.id = p_team_id
  ) then
    raise exception 'Team not found' using errcode = 'P0002';
  end if;

  update public.teams
  set name = p_name
  where org_id = v_org
    and id = p_team_id;
end;
$$;

create or replace function public.delete_team (p_team_id uuid) returns void language plpgsql security definer
set
  search_path = public as $$
declare
  v_org uuid := public.get_current_org_id();
begin
  if not public.is_current_user_manager() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.teams t
    where t.org_id = v_org
      and t.id = p_team_id
  ) then
    raise exception 'Team not found' using errcode = 'P0002';
  end if;

  if exists (
    select 1
    from public.teams t
    where t.org_id = v_org
      and t.id = p_team_id
      and t.is_default = true
  ) then
    raise exception 'Cannot delete default team' using errcode = '42501';
  end if;

  delete from public.teams
  where org_id = v_org
    and id = p_team_id;
end;
$$;

create or replace function public.upsert_team_assignment (p_team_id uuid, p_user_id uuid, p_relation text) returns void language plpgsql security definer
set
  search_path = public as $$
declare
  v_org uuid := public.get_current_org_id();
begin
  if not public.is_current_user_manager() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  if p_relation not in ('member', 'supervisor') then
    raise exception 'Invalid relation' using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.teams t
    where t.org_id = v_org
      and t.id = p_team_id
  ) then
    raise exception 'Team not found' using errcode = 'P0002';
  end if;

  if not exists (
    select 1
    from public.users u
    where u.org_id = v_org
      and u.auth_user_id = p_user_id
  ) then
    raise exception 'User not found' using errcode = 'P0002';
  end if;

  -- A person holds one role in a team: the new one replaces the other in the same step
  delete from public.team_assignments
  where org_id = v_org
    and team_id = p_team_id
    and user_id = p_user_id
    and relation <> p_relation;

  insert into public.team_assignments (org_id, team_id, user_id, relation)
  values (v_org, p_team_id, p_user_id, p_relation)
  on conflict do nothing;
end;
$$;

create or replace function public.remove_team_assignment (p_team_id uuid, p_user_id uuid, p_relation text) returns void language plpgsql security definer
set
  search_path = public as $$
declare
  v_org uuid := public.get_current_org_id();
  v_default boolean;
begin
  if not public.is_current_user_manager() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  if p_relation not in ('member', 'supervisor') then
    raise exception 'Invalid relation' using errcode = '22023';
  end if;

  select t.is_default into v_default
  from public.teams t
  where t.org_id = v_org
    and t.id = p_team_id;

  if not found then
    raise exception 'Team not found' using errcode = 'P0002';
  end if;

  -- Everyone stays in the default team; only their role in it changes, through upsert_team_assignment
  if v_default then
    raise exception 'Cannot remove from default team' using errcode = '42501';
  end if;

  delete from public.team_assignments
  where org_id = v_org
    and team_id = p_team_id
    and user_id = p_user_id
    and relation = p_relation;
end;
$$;

-- Puts back everyone who is in no role in their organization's default team
insert into
  public.team_assignments (org_id, team_id, user_id, relation)
select
  u.org_id,
  t.id,
  u.auth_user_id,
  'member'
from
  public.users u
  join public.teams t on t.org_id = u.org_id
  and t.is_default
where
  not exists (
    select
      1
    from
      public.team_assignments ta
    where
      ta.team_id = t.id
      and ta.user_id = u.auth_user_id
  );
