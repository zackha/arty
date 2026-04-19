-- Atomic RPC: list tickets visible to the current user with user info joined
drop function if exists public.list_tickets ();

create function public.list_tickets () returns table (
  id uuid,
  number int,
  title text,
  description text,
  priority text,
  status text,
  created_at timestamptz,
  updated_at timestamptz,
  created_by uuid,
  assigned_to uuid,
  comment_count int,
  attachment_count int,
  is_unread boolean,
  created_by_user jsonb,
  assigned_to_user jsonb
) language sql stable security definer
set
  search_path = public as $$
  select
    t.id,
    t.number,
    t.title,
    t.description,
    t.priority,
    t.status,
    t.created_at,
    t.updated_at,
    t.created_by,
    t.assigned_to,
    t.comment_count,
    t.attachment_count,
    not exists (
      select 1 from jsonb_array_elements(t.seen) e
      where (e->>'user_id') = auth.uid()::text
    ) as is_unread,
    (select jsonb_build_object(
        'auth_user_id', u.auth_user_id,
        'first_name',   u.first_name,
        'last_name',    u.last_name,
        'email',        u.email,
        'role',         u.role,
        'avatar_path',  u.avatar_path
      ) from public.users u where u.org_id = public.get_current_org_id() and u.auth_user_id = t.created_by
    ) as created_by_user,
    (select jsonb_build_object(
        'auth_user_id', u.auth_user_id,
        'first_name',   u.first_name,
        'last_name',    u.last_name,
        'email',        u.email,
        'role',         u.role,
        'avatar_path',  u.avatar_path
      ) from public.users u where u.org_id = public.get_current_org_id() and u.auth_user_id = t.assigned_to
    ) as assigned_to_user
  from public.tickets t
  where t.org_id = public.get_current_org_id()
    and (
      t.created_by = auth.uid()
      or t.assigned_to = auth.uid()
      or exists (
        select 1
        from public.team_assignments supervisor
        join public.team_assignments member
          on member.org_id = supervisor.org_id
         and member.team_id = supervisor.team_id
         and member.user_id in (t.created_by, t.assigned_to)
        where supervisor.org_id = public.get_current_org_id()
          and supervisor.user_id = auth.uid()
          and supervisor.relation = 'supervisor'
      )
    )
  order by t.updated_at desc;
$$;

revoke all on function public.list_tickets ()
from
  public;

grant
execute on function public.list_tickets () to authenticated;
