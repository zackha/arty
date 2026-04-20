-- Atomic RPCs: me + org mutations
drop function if exists public.update_me (text, text, text, text);

drop function if exists public.touch_last_seen ();

drop function if exists public.update_notifications (boolean, jsonb);

drop function if exists public.update_organization (text, text);

-- ── update_me ─────────────────────────────────────────────────────────────────
create function public.update_me (
  p_first_name text,
  p_last_name text,
  p_avatar_path text default null,
  p_description text default null
) returns void language sql security definer
set
  search_path = public as $$
  update public.users
  set first_name  = p_first_name,
      last_name   = p_last_name,
      avatar_path = nullif(btrim(coalesce(p_avatar_path, '')), ''),
      description = p_description
  where auth_user_id = auth.uid();
$$;

-- ── touch_last_seen ───────────────────────────────────────────────────────────
create function public.touch_last_seen () returns void language sql security definer
set
  search_path = public as $$
  update public.users set last_seen_at = now() where auth_user_id = auth.uid();
$$;

-- ── update_notifications ──────────────────────────────────────────────────────
create function public.update_notifications (
  p_assigned_ticket_notifications boolean,
  p_supervised_team_notifications jsonb
) returns void language sql security definer
set
  search_path = public as $$
  update public.users
  set assigned_ticket_notifications  = p_assigned_ticket_notifications,
      supervised_team_notifications  = p_supervised_team_notifications
  where auth_user_id = auth.uid();
$$;

-- ── update_organization ───────────────────────────────────────────────────────
create function public.update_organization (p_name text, p_logo_path text default null) returns void language plpgsql security definer
set
  search_path = public as $$
begin
  if not public.is_current_user_manager() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;
  update public.organizations
  set name      = p_name,
      logo_path = nullif(btrim(coalesce(p_logo_path, '')), '')
  where id = public.get_current_org_id();
end;
$$;

-- Permissions
revoke all on function public.update_me (text, text, text, text)
from
  public;

revoke all on function public.touch_last_seen ()
from
  public;

revoke all on function public.update_notifications (boolean, jsonb)
from
  public;

revoke all on function public.update_organization (text, text)
from
  public;

grant
execute on function public.update_me (text, text, text, text) to authenticated;

grant
execute on function public.touch_last_seen () to authenticated;

grant
execute on function public.update_notifications (boolean, jsonb) to authenticated;

grant
execute on function public.update_organization (text, text) to authenticated;
