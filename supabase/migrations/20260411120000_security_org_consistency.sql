begin;

revoke update on public.users from authenticated;
grant update (first_name, last_name, avatar_path, description, last_seen_at) on public.users to authenticated;

alter table public.tickets alter column number drop default;

drop trigger if exists enforce_ticket_number_from_function on public.tickets;
drop function if exists public.enforce_ticket_number_from_function();

alter table public.ticket_seen add column if not exists org_id uuid;

update public.ticket_seen ts
set org_id = t.org_id
from public.tickets t
where ts.ticket_id = t.id
  and ts.org_id is null;

alter table public.ticket_seen alter column org_id set not null;

alter table public.ticket_seen drop constraint if exists ticket_seen_pkey;
alter table public.ticket_seen drop constraint if exists ticket_seen_ticket_id_fkey;
alter table public.ticket_seen drop constraint if exists ticket_seen_user_id_fkey;
alter table public.ticket_seen drop constraint if exists ticket_seen_org_ticket_fkey;
alter table public.ticket_seen drop constraint if exists ticket_seen_org_user_fkey;

alter table public.ticket_seen
  add constraint ticket_seen_pkey primary key (org_id, ticket_id, user_id),
  add constraint ticket_seen_org_ticket_fkey foreign key (org_id, ticket_id)
    references public.tickets (org_id, id) on delete cascade not valid,
  add constraint ticket_seen_org_user_fkey foreign key (org_id, user_id)
    references public.users (org_id, auth_user_id) on delete cascade not valid;

alter table public.ticket_seen validate constraint ticket_seen_org_ticket_fkey;
alter table public.ticket_seen validate constraint ticket_seen_org_user_fkey;

drop index if exists public.idx_ticket_seen_ticket_seen_at;
drop index if exists public.idx_ticket_seen_user_id;
create index if not exists idx_ticket_seen_org_ticket_seen_at on public.ticket_seen (org_id, ticket_id, seen_at);
create index if not exists idx_ticket_seen_org_user_id on public.ticket_seen (org_id, user_id);

alter table public.chat_participants add column if not exists org_id uuid;

update public.chat_participants cp
set org_id = t.org_id
from public.chat_threads t
where cp.thread_id = t.id
  and cp.org_id is null;

alter table public.chat_participants alter column org_id set not null;

alter table public.chat_participants drop constraint if exists chat_participants_pkey;
alter table public.chat_participants drop constraint if exists chat_participants_thread_id_fkey;
alter table public.chat_participants drop constraint if exists chat_participants_user_id_fkey;
alter table public.chat_participants drop constraint if exists chat_participants_org_thread_fkey;
alter table public.chat_participants drop constraint if exists chat_participants_org_user_fkey;

alter table public.chat_participants
  add constraint chat_participants_pkey primary key (org_id, thread_id, user_id),
  add constraint chat_participants_org_thread_fkey foreign key (org_id, thread_id)
    references public.chat_threads (org_id, id) on delete cascade not valid,
  add constraint chat_participants_org_user_fkey foreign key (org_id, user_id)
    references public.users (org_id, auth_user_id) on delete cascade not valid;

alter table public.chat_participants validate constraint chat_participants_org_thread_fkey;
alter table public.chat_participants validate constraint chat_participants_org_user_fkey;

drop index if exists public.idx_chat_participants_user_thread;
create index if not exists idx_chat_participants_org_user_thread on public.chat_participants (org_id, user_id, thread_id);
create index if not exists idx_chat_participants_org_thread on public.chat_participants (org_id, thread_id);

with moved_paths as (
  select path as old_path, org_id::text || '/' || path as new_path
  from public.ticket_attachments
  where path like 'tickets/%'
  union
  select path as old_path, org_id::text || '/' || path as new_path
  from public.ticket_comment_attachments
  where path like 'tickets/%'
)
update storage.objects o
set name = moved_paths.new_path
from moved_paths
where o.bucket_id = 'ticket-attachments'
  and o.name = moved_paths.old_path
  and not exists (
    select 1
    from storage.objects existing
    where existing.bucket_id = o.bucket_id
      and existing.name = moved_paths.new_path
  );

update public.ticket_attachments
set path = org_id::text || '/' || path
where path like 'tickets/%';

update public.ticket_comment_attachments
set path = org_id::text || '/' || path
where path like 'tickets/%';

create or replace function public.is_thread_participant(p_thread_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.chat_participants cp
    where cp.org_id = public.current_org_id()
      and cp.thread_id = p_thread_id
      and cp.user_id = p_user_id
  );
$$;

create or replace function public.list_chat_threads()
returns table (
  id uuid,
  org_id uuid,
  created_by uuid,
  title text,
  icon_path text,
  last_message_at timestamptz,
  created_at timestamptz,
  display_title text,
  unread_count integer,
  last_message_body text,
  participant_user_ids uuid[]
)
language sql
stable
security definer
set search_path = public
as $$
  with my_threads as (
    select cp.org_id, cp.thread_id, cp.last_read_at
    from public.chat_participants cp
    where cp.org_id = public.current_org_id()
      and cp.user_id = auth.uid()
  ),
  participants as (
    select
      cp.org_id,
      cp.thread_id,
      coalesce(array_agg(cp.user_id order by cp.joined_at) filter (where cp.user_id <> auth.uid()), '{}'::uuid[]) as participant_user_ids,
      coalesce(
        array_agg(coalesce(nullif(btrim(concat_ws(' ', u.first_name, u.last_name)), ''), 'Birisi') order by cp.joined_at)
          filter (where cp.user_id <> auth.uid()),
        '{}'::text[]
      ) as participant_names
    from public.chat_participants cp
    join my_threads mt on mt.org_id = cp.org_id and mt.thread_id = cp.thread_id
    join public.users u on u.org_id = cp.org_id and u.auth_user_id = cp.user_id
    group by cp.org_id, cp.thread_id
  )
  select
    t.id,
    t.org_id,
    t.created_by,
    t.title,
    t.icon_path,
    t.last_message_at,
    t.created_at,
    case
      when nullif(btrim(t.title), '') is not null then btrim(t.title)
      when coalesce(array_length(p.participant_names, 1), 0) = 1 then coalesce(p.participant_names[1], 'DM')
      when coalesce(array_length(p.participant_names, 1), 0) > 1 then array_to_string(p.participant_names[1:3], ', ')
      else 'Sohbet'
    end as display_title,
    coalesce((
      select count(*)::integer
      from public.chat_messages m
      where m.org_id = t.org_id
        and m.thread_id = t.id
        and m.author_id <> auth.uid()
        and m.created_at > coalesce(mt.last_read_at, '-infinity'::timestamptz)
    ), 0) as unread_count,
    coalesce((
      select
        case
          when btrim(m.body) <> '' then btrim(m.body)
          when jsonb_array_length(m.attachments) > 0 then 'Ekli mesaj'
          else ''
        end
      from public.chat_messages m
      where m.org_id = t.org_id
        and m.thread_id = t.id
      order by m.created_at desc
      limit 1
    ), '') as last_message_body,
    coalesce(p.participant_user_ids, '{}'::uuid[]) as participant_user_ids
  from my_threads mt
  join public.chat_threads t on t.org_id = mt.org_id and t.id = mt.thread_id
  left join participants p on p.org_id = t.org_id and p.thread_id = t.id
  order by coalesce(t.last_message_at, t.created_at) desc;
$$;

create or replace function public.create_ticket_with_number(
  p_org_id uuid,
  p_created_by uuid,
  p_assigned_to uuid,
  p_title text,
  p_description text,
  p_priority text default 'medium',
  p_status text default 'open',
  p_created_at timestamptz default now(),
  p_updated_at timestamptz default now()
)
returns table (
  id uuid,
  number bigint,
  title text,
  priority text,
  status text,
  assigned_to uuid,
  description text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_auth_uid uuid := auth.uid();
  v_org_id uuid := public.current_org_id();
  v_number bigint;
begin
  if v_auth_uid is null then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;

  if p_org_id is distinct from v_org_id then
    raise exception 'Invalid organization' using errcode = '42501';
  end if;

  if p_created_by is distinct from v_auth_uid then
    raise exception 'Invalid creator' using errcode = '42501';
  end if;

  if nullif(btrim(p_title), '') is null then
    raise exception 'Title is required' using errcode = '23514';
  end if;

  if nullif(btrim(p_description), '') is null then
    raise exception 'Description is required' using errcode = '23514';
  end if;

  if not exists (
    select 1
    from public.users u
    where u.org_id = p_org_id
      and u.auth_user_id = p_assigned_to
  ) then
    raise exception 'Assigned user not in your organization' using errcode = '23503';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_org_id::text, 0));

  select coalesce(max(t.number), 0) + 1
  into v_number
  from public.tickets t
  where t.org_id = p_org_id;

  return query
  insert into public.tickets (
    org_id,
    number,
    created_by,
    assigned_to,
    title,
    description,
    priority,
    status,
    created_at,
    updated_at
  )
  values (
    p_org_id,
    v_number,
    p_created_by,
    p_assigned_to,
    btrim(p_title),
    btrim(p_description),
    p_priority,
    p_status,
    p_created_at,
    p_updated_at
  )
  returning tickets.id, tickets.number, tickets.title, tickets.priority, tickets.status, tickets.assigned_to, tickets.description;
end;
$$;

grant execute on function public.create_ticket_with_number(uuid, uuid, uuid, text, text, text, text, timestamptz, timestamptz) to authenticated;
revoke select, insert, update, delete on public.tickets from authenticated;
grant select (
  id,
  org_id,
  number,
  created_by,
  assigned_to,
  title,
  description,
  priority,
  status,
  comment_count,
  attachment_count,
  created_at,
  updated_at
) on public.tickets to authenticated;
revoke insert, update, delete on public.ticket_comments from authenticated;
revoke insert, update, delete on public.ticket_events from authenticated;
revoke insert, update, delete on public.ticket_attachments from authenticated;
revoke insert, update, delete on public.ticket_comment_attachments from authenticated;
revoke select, insert, update, delete on public.ticket_seen from authenticated;

drop policy if exists users_update_self on public.users;
create policy users_update_self
on public.users
for update
to authenticated
using (auth_user_id = auth.uid() and org_id = public.current_org_id())
with check (auth_user_id = auth.uid() and org_id = public.current_org_id());

drop policy if exists tickets_select_same_org on public.tickets;
create policy tickets_select_same_org
on public.tickets
for select
to authenticated
using (org_id = public.current_org_id());

drop policy if exists tickets_insert_own_org on public.tickets;

drop policy if exists ticket_comments_select_same_org on public.ticket_comments;
create policy ticket_comments_select_same_org
on public.ticket_comments
for select
to authenticated
using (org_id = public.current_org_id());

drop policy if exists ticket_events_select_same_org on public.ticket_events;
create policy ticket_events_select_same_org
on public.ticket_events
for select
to authenticated
using (org_id = public.current_org_id());

drop policy if exists ticket_attachments_select_same_org on public.ticket_attachments;
create policy ticket_attachments_select_same_org
on public.ticket_attachments
for select
to authenticated
using (org_id = public.current_org_id());

drop policy if exists ticket_comment_attachments_select_same_org on public.ticket_comment_attachments;
create policy ticket_comment_attachments_select_same_org
on public.ticket_comment_attachments
for select
to authenticated
using (org_id = public.current_org_id());

drop policy if exists ticket_seen_select_same_org on public.ticket_seen;
drop policy if exists ticket_seen_upsert_self_same_org on public.ticket_seen;
drop policy if exists ticket_seen_update_self_same_org on public.ticket_seen;
drop policy if exists storage_user_avatars_read_public on storage.objects;
drop policy if exists storage_org_logos_read_public on storage.objects;
drop policy if exists storage_chat_thread_icons_read_public on storage.objects;

drop policy if exists chat_threads_select_participant on public.chat_threads;
create policy chat_threads_select_participant
on public.chat_threads
for select
to authenticated
using (org_id = public.current_org_id() and public.is_thread_participant(id));

drop policy if exists chat_participants_select_visible on public.chat_participants;
create policy chat_participants_select_visible
on public.chat_participants
for select
to authenticated
using (
  org_id = public.current_org_id()
  and (user_id = auth.uid() or public.is_thread_participant(thread_id))
);

drop policy if exists chat_messages_select_participant on public.chat_messages;
create policy chat_messages_select_participant
on public.chat_messages
for select
to authenticated
using (org_id = public.current_org_id() and public.is_thread_participant(thread_id));

alter table public.ticket_attachments drop constraint if exists ticket_attachments_path_org_prefix_check;
alter table public.ticket_attachments
  add constraint ticket_attachments_path_org_prefix_check
  check (path like org_id::text || '/tickets/%') not valid;

alter table public.ticket_attachments validate constraint ticket_attachments_path_org_prefix_check;

alter table public.ticket_comment_attachments drop constraint if exists ticket_comment_attachments_path_org_prefix_check;
alter table public.ticket_comment_attachments
  add constraint ticket_comment_attachments_path_org_prefix_check
  check (path like org_id::text || '/tickets/%') not valid;

alter table public.ticket_comment_attachments validate constraint ticket_comment_attachments_path_org_prefix_check;

drop policy if exists storage_ticket_attachments_insert_authenticated on storage.objects;
drop policy if exists storage_ticket_attachments_update_authenticated on storage.objects;
drop policy if exists storage_ticket_attachments_delete_authenticated on storage.objects;
drop policy if exists storage_ticket_attachments_insert_org on storage.objects;
drop policy if exists storage_ticket_attachments_update_org on storage.objects;
drop policy if exists storage_ticket_attachments_delete_org on storage.objects;

create policy storage_ticket_attachments_insert_org
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'ticket-attachments'
  and split_part(name, '/', 1) = coalesce(public.current_org_id()::text, '')
  and split_part(name, '/', 2) = 'tickets'
);

create policy storage_ticket_attachments_update_org
on storage.objects
for update
to authenticated
using (
  bucket_id = 'ticket-attachments'
  and split_part(name, '/', 1) = coalesce(public.current_org_id()::text, '')
  and split_part(name, '/', 2) = 'tickets'
)
with check (
  bucket_id = 'ticket-attachments'
  and split_part(name, '/', 1) = coalesce(public.current_org_id()::text, '')
  and split_part(name, '/', 2) = 'tickets'
);

create policy storage_ticket_attachments_delete_org
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'ticket-attachments'
  and split_part(name, '/', 1) = coalesce(public.current_org_id()::text, '')
  and split_part(name, '/', 2) = 'tickets'
);

commit;
