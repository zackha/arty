begin;

alter table public.chat_threads add column icon_path text;

commit;