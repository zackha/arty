begin;

alter table public.chat_messages replica identity full;

commit;