begin;

delete from public.chat_messages
where deleted_at is not null;

drop index if exists public.idx_chat_messages_thread_created_at_not_deleted;
drop trigger if exists set_chat_messages_updated_at on public.chat_messages;
alter table public.chat_threads
  drop constraint if exists chat_threads_type_check;

alter table public.chat_messages
  drop column if exists updated_at,
  drop column if exists deleted_at;

alter table public.chat_threads
  drop column if exists type,
  drop column if exists title;

alter table public.chat_participants
  drop column if exists last_read_at;

revoke update on public.chat_threads from authenticated;
revoke delete on public.chat_participants from authenticated;
revoke update on public.chat_participants from authenticated;

drop policy if exists chat_threads_update_group_participant on public.chat_threads;
drop policy if exists chat_participants_delete_self on public.chat_participants;
drop policy if exists chat_participants_update_self on public.chat_participants;

do $$
begin
  execute 'alter publication supabase_realtime drop table public.chat_messages';
exception
  when others then null;
end
$$;

do $$
begin
  execute 'alter publication supabase_realtime drop table public.chat_participants';
exception
  when others then null;
end
$$;

commit;
