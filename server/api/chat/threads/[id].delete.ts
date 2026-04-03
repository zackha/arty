import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";
import { removeStoragePaths } from "~~/server/lib/storage";

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  const supa = await serverSupabaseClient(event);
  const { data: part, error: partErr } = await supa.from("chat_participants").select("thread_id").eq("thread_id", threadId).eq("user_id", uid).maybeSingle();
  if (partErr) throw bad(400, partErr.message);
  if (!part) throw bad(404, "Thread not found");

  const admin = serverSupabaseServiceRole(event);
  const { data: thread, error: threadErr } = await admin.from("chat_threads").select("icon_path").eq("id", threadId).maybeSingle();
  if (threadErr) throw bad(400, threadErr.message);
  const { error } = await admin.from("chat_threads").delete().eq("id", threadId);
  if (error) throw bad(400, error.message);
  await removeStoragePaths(admin.storage, "chat-thread-icons", [thread?.icon_path]);

  return { ok: true };
});
