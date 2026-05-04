create table public.ticket_views (
  org_id uuid not null,
  ticket_id uuid not null,
  user_id uuid not null,
  viewed_at timestamptz not null default now(),
  constraint ticket_views_pkey primary key (ticket_id, user_id),
  constraint ticket_views_org_ticket_fkey foreign key (org_id, ticket_id) references public.tickets (org_id, id) on delete cascade,
  constraint ticket_views_org_user_fkey foreign key (org_id, user_id) references public.users (org_id, auth_user_id) on delete cascade
);

drop function if exists public.get_ticket (uuid);

create or replace function public.get_ticket (p_ticket_id uuid) returns table (
  id uuid,
  number bigint,
  title text,
  description text,
  priority text,
  status text,
  created_at timestamptz,
  updated_at timestamptz,
  created_by uuid,
  assigned_to uuid,
  attachments jsonb,
  comment_attachments jsonb,
  comments jsonb,
  events jsonb,
  views jsonb
) language plpgsql security definer
set
  search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_org uuid := public.get_current_org_id();
begin
  if v_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if v_org is null then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if not public.can_access_ticket(p_ticket_id) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  insert into public.ticket_views (org_id, ticket_id, user_id, viewed_at)
  values (v_org, p_ticket_id, v_uid, now())
  on conflict (ticket_id, user_id) do update set viewed_at = now();

  return query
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
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id',          a.id,
            'path',        a.path,
            'name',        a.name,
            'size',        a.size,
            'mime',        a.mime,
            'created_at',  a.created_at,
            'uploader_id', a.uploader_id
          ) order by a.created_at
        )
        from public.ticket_attachments a
        where a.org_id    = v_org
          and a.ticket_id = p_ticket_id
      ),
      '[]'::jsonb
    ) as attachments,
    coalesce(
      (
        select jsonb_object_agg(
          ca.comment_id::text,
          (
            select jsonb_agg(
              jsonb_build_object(
                'id',          ca2.id,
                'path',        ca2.path,
                'name',        ca2.name,
                'size',        ca2.size,
                'mime',        ca2.mime,
                'created_at',  ca2.created_at,
                'uploader_id', ca2.uploader_id
              ) order by ca2.created_at
            )
            from public.ticket_comment_attachments ca2
            where ca2.org_id     = v_org
              and ca2.ticket_id  = p_ticket_id
              and ca2.comment_id = ca.comment_id
          )
        )
        from (
          select distinct comment_id
          from public.ticket_comment_attachments
          where org_id    = v_org
            and ticket_id = p_ticket_id
        ) ca
      ),
      '{}'::jsonb
    ) as comment_attachments,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id',         c.id,
            'type',       'comment',
            'actor_id',   c.author_id,
            'created_at', c.created_at,
            'updated_at', c.updated_at,
            'data',       jsonb_build_object('commentId', c.id, 'message', c.body)
          ) order by c.created_at
        )
        from public.ticket_comments c
        where c.org_id    = v_org
          and c.ticket_id = p_ticket_id
      ),
      '[]'::jsonb
    ) as comments,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id',         ev.id,
            'type',       ev.type,
            'actor_id',   ev.actor_id,
            'created_at', ev.created_at,
            'data',       coalesce(ev.payload, '{}'::jsonb)
          ) order by ev.created_at
        )
        from public.ticket_events ev
        where ev.org_id    = v_org
          and ev.ticket_id = p_ticket_id
          and ev.type      <> 'comment'
      ),
      '[]'::jsonb
    ) as events,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'user_id',   tv.user_id,
            'viewed_at', tv.viewed_at
          ) order by tv.viewed_at
        )
        from public.ticket_views tv
        where tv.org_id    = v_org
          and tv.ticket_id = p_ticket_id
      ),
      '[]'::jsonb
    ) as views
  from public.tickets t
  where t.org_id = v_org
    and t.id     = p_ticket_id;
end;
$$;

revoke all on function public.get_ticket (uuid)
from
  public;

grant
execute on function public.get_ticket (uuid) to authenticated;
