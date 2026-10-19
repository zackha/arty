begin;

-- Screen share runs on private Realtime channels:
--   screen:<sharer>            requests to a person; anyone in their organization may ask
--   screen:<sharer>:<viewer>   one viewing session; only those two people may join
create or replace function public.can_join_screen_channel (p_topic text) returns boolean language sql stable security definer
set
  search_path = public as $$
  select case
    when p_topic ~ '^screen:[0-9a-f-]{36}$' then exists (
      select 1
      from public.users u
      where u.auth_user_id::text = split_part(p_topic, ':', 2)
        and u.org_id = public.get_current_org_id()
        and u.deactivated_at is null
    )
    when p_topic ~ '^screen:[0-9a-f-]{36}:[0-9a-f-]{36}$' then auth.uid()::text in (split_part(p_topic, ':', 2), split_part(p_topic, ':', 3))
    and (
      select count(*)
      from public.users u
      where u.auth_user_id::text in (split_part(p_topic, ':', 2), split_part(p_topic, ':', 3))
        and u.org_id = public.get_current_org_id()
        and u.deactivated_at is null
    ) = 2
    else false
  end;
$$;

revoke all on function public.can_join_screen_channel (text)
from
  public;

grant
execute on function public.can_join_screen_channel (text) to authenticated;

create policy screen_share_receive on realtime.messages for
select
  to authenticated using (
    realtime.messages.extension = 'broadcast'
    and public.can_join_screen_channel (realtime.topic ())
  );

create policy screen_share_send on realtime.messages for insert to authenticated
with
  check (
    realtime.messages.extension = 'broadcast'
    and public.can_join_screen_channel (realtime.topic ())
  );

commit;
