// server/api/chat/threads.get.ts
import { serverSupabaseClient } from "#supabase/server";
import { mustUid, bad } from "~~/server/lib/app";

export default defineEventHandler(async (event) => {
  await mustUid(event);
  const supa = await serverSupabaseClient(event);
  const { data, error } = await (supa as typeof supa & ChatThreadsRpc).rpc("list_chat_threads");
  if (error) throw bad(400, error.message);
  return data ?? [];
});
