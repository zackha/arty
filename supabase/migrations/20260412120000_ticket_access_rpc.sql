begin;

create or replace function public.can_access_ticket (p_ticket_id uuid) returns boolean language sql stable security definer
set
  search_path = public as $$
  select exists (
    select 1
    from public.tickets t
    where t.org_id = public.current_org_id()
      and t.id = p_ticket_id
      and (
        t.created_by = auth.uid()
        or t.assigned_to = auth.uid()
        or exists (
          select 1
          from public.team_assignments supervisor
          join public.team_assignments member on member.org_id = supervisor.org_id
            and member.team_id = supervisor.team_id
            and member.user_id in (t.created_by, t.assigned_to)
          where supervisor.org_id = public.current_org_id()
            and supervisor.user_id = auth.uid()
            and supervisor.relation = 'supervisor'
        )
      )
  );
$$;

revoke all on function public.can_access_ticket (uuid)
from
  public;

grant
execute on function public.can_access_ticket (uuid) to authenticated;

create or replace function public.mark_ticket_seen (p_ticket_id uuid) returns void language plpgsql security definer
set
  search_path = public as $$
declare
  v_auth_uid uuid := auth.uid();
  v_org_id uuid := public.current_org_id();
begin
  if v_auth_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org_id is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if not public.can_access_ticket(p_ticket_id) then
    raise exception 'Ticket not found' using errcode = '42501';
  end if;

  insert into public.ticket_events (org_id, ticket_id, actor_id, type, payload, created_at)
  values (v_org_id, p_ticket_id, v_auth_uid, 'seen', null, now())
  on conflict (org_id, ticket_id, actor_id)
  where
    type = 'seen'
  do update
  set
    created_at = excluded.created_at,
    payload = null;
end;
$$;

revoke all on function public.mark_ticket_seen (uuid)
from
  public;

grant
execute on function public.mark_ticket_seen (uuid) to authenticated;

commit;
