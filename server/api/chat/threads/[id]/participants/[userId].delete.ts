import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";
import { removeStoragePaths } from "~~/server/lib/storage";

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const threadId = event.context.params?.id;
  const userId = event.context.params?.userId;
  if (!threadId || !userId) throw bad(400, "Missing params");

  const supa = await serverSupabaseClient(event);
  const { data: mine, error: mineErr } = await supa.from("chat_participants").select("thread_id").eq("thread_id", threadId).eq("user_id", uid).maybeSingle();
  if (mineErr) throw bad(400, mineErr.message);
  if (!mine) throw bad(404, "Thread not found");

  const admin = serverSupabaseServiceRole(event);
  const { error } = await admin.from("chat_participants").delete().eq("thread_id", threadId).eq("user_id", userId);
  if (error) throw bad(400, error.message);

  const { count, error: countErr } = await admin.from("chat_participants").select("*", { count: "exact", head: true }).eq("thread_id", threadId);
  if (countErr) throw bad(400, countErr.message);

  if ((count ?? 0) <= 1) {
    const { data: thread, error: threadErr } = await admin.from("chat_threads").select("icon_path").eq("id", threadId).maybeSingle();
    if (threadErr) throw bad(400, threadErr.message);
    const { error: deleteErr } = await admin.from("chat_threads").delete().eq("id", threadId);
    if (deleteErr) throw bad(400, deleteErr.message);
    await removeStoragePaths(admin.storage, "chat-thread-icons", [thread?.icon_path]);
    return { ok: true };
  }

  return { ok: true };
});
