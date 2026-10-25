begin;

-- Every device, a phone or a desktop app (macOS, Windows), is known by an id its app keeps for the installation.
-- The Expo push token is only how a phone that allowed notifications is reached: desktop apps have none, and
-- signing out clears it, so the device stays known. The table is still empty, so the id can be required from the start.
alter table public.user_devices
add column install_id uuid not null unique,
alter column push_token
drop not null,
drop constraint user_devices_platform_check,
add constraint user_devices_platform_check check (
  platform in ('ios', 'android', 'macos', 'windows')
);

-- Each time the app opens: a new installation is added, a known one refreshed, and one someone else last used
-- moves to the caller. A push token belongs to one installation, so a token that moved here leaves the old one.
create or replace function public.register_device (
  p_install_id uuid,
  p_platform text,
  p_push_token text default null,
  p_brand text default null,
  p_model text default null,
  p_os_version text default null,
  p_app_version text default null
) returns void language plpgsql security definer
set
  search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  update public.user_devices
  set push_token = null
  where push_token = p_push_token
    and install_id <> p_install_id;

  insert into public.user_devices (org_id, user_id, install_id, push_token, platform, brand, model, os_version, app_version)
  values (public.get_current_org_id(), auth.uid(), p_install_id, p_push_token, p_platform, p_brand, p_model, p_os_version, p_app_version)
  on conflict (install_id) do update
  set org_id = excluded.org_id,
      user_id = excluded.user_id,
      push_token = excluded.push_token,
      platform = excluded.platform,
      brand = excluded.brand,
      model = excluded.model,
      os_version = excluded.os_version,
      app_version = excluded.app_version,
      last_seen_at = now();
end;
$$;

-- Signing out on a device stops its push; the device itself stays known.
create or replace function public.sign_out_device (p_install_id uuid) returns void language sql security definer
set
  search_path = public as $$
  update public.user_devices
  set push_token = null
  where install_id = p_install_id
    and user_id = auth.uid();
$$;

revoke all on function public.register_device (uuid, text, text, text, text, text, text)
from
  public;

revoke all on function public.sign_out_device (uuid)
from
  public;

grant
execute on function public.register_device (uuid, text, text, text, text, text, text) to authenticated;

grant
execute on function public.sign_out_device (uuid) to authenticated;

commit;
