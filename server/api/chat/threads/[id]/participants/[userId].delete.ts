import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";
import { removeStoragePaths } from "~~/server/lib/storage";

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const threadId = event.context.params?.id;
  const userId = event.context.params?.userId;
  if (!threadId || !userId) throw bad(400, "Missing params");

  const supa = await serverSupabaseClient(event);
  const admin = serverSupabaseServiceRole(event);

  const [{ data: mine, error: mineErr }, { data: thread, error: threadErr }, { count, error: countErr }, { data: target, error: targetErr }] = await Promise.all([
    supa.from("chat_participants").select("thread_id").eq("thread_id", threadId).eq("user_id", uid).maybeSingle(),
    admin.from("chat_threads").select("created_by, title, icon_path").eq("id", threadId).maybeSingle(),
    admin.from("chat_participants").select("*", { count: "exact", head: true }).eq("thread_id", threadId),
    admin.from("chat_participants").select("thread_id").eq("thread_id", threadId).eq("user_id", userId).maybeSingle(),
  ]);

  if (mineErr) throw bad(400, mineErr.message);
  if (threadErr) throw bad(400, threadErr.message);
  if (countErr) throw bad(400, countErr.message);
  if (targetErr) throw bad(400, targetErr.message);
  if (!mine || !thread) throw bad(404, "Thread not found");
  if (!thread.title?.trim() && (count ?? 0) < 3) throw bad(400, "DM uyeleri degistirilemez.");
  if (!target) return { ok: true };
  if (userId !== uid && thread.created_by !== uid) throw bad(403, "Sadece grup olusturan uye cikarabilir.");

  if (userId === uid && thread.created_by === uid && (count ?? 0) > 1) {
    const { data, error } = await admin.from("chat_participants").select("user_id").eq("thread_id", threadId).neq("user_id", userId).limit(1).maybeSingle();
    if (error) throw bad(400, error.message);
    if (data?.user_id) {
      const { error } = await admin.from("chat_threads").update({ created_by: data.user_id }).eq("id", threadId);
      if (error) throw bad(400, error.message);
    }
  }

  const { error } = await admin.from("chat_participants").delete().eq("thread_id", threadId).eq("user_id", userId);
  if (error) throw bad(400, error.message);

  const { count: nextCount, error: nextCountErr } = await admin.from("chat_participants").select("*", { count: "exact", head: true }).eq("thread_id", threadId);
  if (nextCountErr) throw bad(400, nextCountErr.message);

  if ((nextCount ?? 0) === 0) {
    const { error: deleteErr } = await admin.from("chat_threads").delete().eq("id", threadId);
    if (deleteErr) throw bad(400, deleteErr.message);
    await removeStoragePaths(admin.storage, "chat-thread-icons", [thread.icon_path]);
  }

  return { ok: true };
});
