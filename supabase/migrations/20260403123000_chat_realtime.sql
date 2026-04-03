begin;

alter table public.chat_threads add column title text;
alter table public.chat_participants add column last_read_at timestamptz;

alter publication supabase_realtime add table public.chat_messages;
alter publication supabase_realtime add table public.chat_participants;
alter publication supabase_realtime add table public.chat_threads;

commit;