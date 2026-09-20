begin;

alter table public.users
add column if not exists deactivated_at timestamptz;

create or replace function public.get_current_org_id () returns uuid language sql stable security definer
set
  search_path = public as $$
  select u.org_id
  from public.users u
  where u.auth_user_id = auth.uid()
    and u.deactivated_at is null
  limit 1;
$$;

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
        'inbound_email_token', o.inbound_email_token,
        'paddle_customer_id', o.paddle_customer_id,
        'paddle_subscription_id', o.paddle_subscription_id,
        'paddle_subscription_status', o.paddle_subscription_status,
        'paddle_plan', o.paddle_plan,
        'paddle_seats', o.paddle_seats,
        'paddle_next_billed_at', o.paddle_next_billed_at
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
            'deactivated_at', u.deactivated_at,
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

create or replace function public.deactivate_org_user (p_user_id uuid, p_reassign_to uuid default null) returns table (active_ticket_count integer) language plpgsql security definer
set
  search_path = public as $$
declare
  v_org_id uuid := public.get_current_org_id();
  v_actor_id uuid := auth.uid();
  v_count integer;
begin
  if v_org_id is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if not public.is_current_user_manager() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  if p_user_id = v_actor_id then
    raise exception 'You cannot remove yourself' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.users
    where org_id = v_org_id
      and auth_user_id = p_user_id
      and deactivated_at is null
  ) then
    raise exception 'User not found' using errcode = 'P0002';
  end if;

  if p_reassign_to is not null and not exists (
    select 1
    from public.users
    where org_id = v_org_id
      and auth_user_id = p_reassign_to
      and deactivated_at is null
  ) then
    raise exception 'Replacement user not found' using errcode = 'P0002';
  end if;

  select count(*)::integer
  into v_count
  from public.tickets
  where org_id = v_org_id
    and assigned_to = p_user_id
    and status <> 'closed';

  if v_count > 0 and p_reassign_to is null then
    raise exception 'Replacement user is required' using errcode = '23514';
  end if;

  if v_count > 0 then
    with moved as (
      update public.tickets
      set assigned_to = p_reassign_to,
          updated_at = now()
      where org_id = v_org_id
        and assigned_to = p_user_id
        and status <> 'closed'
      returning id
    )
    insert into public.ticket_events (org_id, ticket_id, actor_id, type, payload)
    select v_org_id, moved.id, v_actor_id, 'assignee_changed', jsonb_build_object('from', p_user_id, 'to', p_reassign_to)
    from moved;
  end if;

  delete from public.team_assignments where org_id = v_org_id and user_id = p_user_id;

  update public.users
  set deactivated_at = now()
  where org_id = v_org_id
    and auth_user_id = p_user_id;

  return query select v_count;
end;
$$;

create or replace function public.reactivate_org_user (p_user_id uuid) returns void language plpgsql security definer
set
  search_path = public as $$
declare
  v_org_id uuid := public.get_current_org_id();
  v_team_id uuid;
begin
  if v_org_id is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if not public.is_current_user_manager() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.users
    where org_id = v_org_id
      and auth_user_id = p_user_id
  ) then
    raise exception 'User not found' using errcode = 'P0002';
  end if;

  update public.users
  set deactivated_at = null
  where org_id = v_org_id
    and auth_user_id = p_user_id;

  select id
  into v_team_id
  from public.teams
  where org_id = v_org_id
    and is_default = true;

  if v_team_id is not null then
    insert into public.team_assignments (org_id, team_id, user_id, relation)
    values (v_org_id, v_team_id, p_user_id, 'member')
    on conflict do nothing;
  end if;

  insert into public.chat_participants (org_id, thread_id, user_id)
  select distinct v_org_id, t.id, p_user_id
  from public.chat_threads t
  where t.org_id = v_org_id
    and (
      t.created_by = p_user_id
      or exists (
        select 1
        from public.chat_messages m
        where m.org_id = v_org_id
          and m.thread_id = t.id
          and m.author_id = p_user_id
      )
    )
  on conflict do nothing;
end;
$$;

revoke all on function public.deactivate_org_user (uuid, uuid)
from
  public;

revoke all on function public.reactivate_org_user (uuid)
from
  public;

grant
execute on function public.deactivate_org_user (uuid, uuid) to authenticated;

grant
execute on function public.reactivate_org_user (uuid) to authenticated;

commit;
