begin;

-- 1. users tablosuna mention_notifications kolonu ekle
alter table public.users
add column mention_notifications boolean not null default true;

-- 2. Eski imzayla update_notifications fonksiyonunu düşür
drop function if exists public.update_notifications (boolean, jsonb);

-- 3. Yeni imzayla yeniden oluştur (mention_notifications parametresi eklendi)
create or replace function public.update_notifications (
  p_assigned_ticket_notifications boolean,
  p_supervised_team_notifications jsonb,
  p_mention_notifications boolean
) returns void language sql security definer
set
  search_path = public as $$
  update public.users
  set assigned_ticket_notifications = p_assigned_ticket_notifications,
      supervised_team_notifications = p_supervised_team_notifications,
      mention_notifications         = p_mention_notifications
  where auth_user_id = auth.uid();
$$;

revoke all on function public.update_notifications (boolean, jsonb, boolean)
from
  public;

grant
execute on function public.update_notifications (boolean, jsonb, boolean) to authenticated;

-- 4. get_me fonksiyonunu güncelle — mention_notifications alanını döndür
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
        jsonb_build_object('id', o.id, 'name', o.name, 'logo_path', o.logo_path, 'created_at', o.created_at)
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

commit;
