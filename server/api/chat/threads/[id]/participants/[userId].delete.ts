import { bad } from "~~/server/lib/app";
import { isDmThread, requireChatThread } from "~~/server/lib/chat";
import { removeStoragePaths } from "~~/server/lib/storage";

export default defineEventHandler(async (event) => {
  const threadId = event.context.params?.id;
  const userId = event.context.params?.userId;
  if (!threadId || !userId) throw bad(400, "Missing params");

  const { uid, admin, thread, count } = await requireChatThread(event, threadId);
  if (isDmThread(thread.title, count)) throw bad(400, "DM uyeleri degistirilemez.");

  const { data: target, error: targetErr } = await admin
    .from("chat_participants")
    .select("thread_id")
    .eq("org_id", thread.org_id)
    .eq("thread_id", threadId)
    .eq("user_id", userId)
    .maybeSingle();
  if (targetErr) throw bad(400, targetErr.message);
  if (!target) return { ok: true };
  if (userId !== uid && thread.created_by !== uid) throw bad(403, "Sadece grup olusturan uye cikarabilir.");

  if (userId === uid && thread.created_by === uid && (count ?? 0) > 1) {
    const { data, error } = await admin
      .from("chat_participants")
      .select("user_id")
      .eq("org_id", thread.org_id)
      .eq("thread_id", threadId)
      .neq("user_id", userId)
      .limit(1)
      .maybeSingle();
    if (error) throw bad(400, error.message);
    if (data?.user_id) {
      const { error } = await admin.from("chat_threads").update({ created_by: data.user_id }).eq("org_id", thread.org_id).eq("id", threadId);
      if (error) throw bad(400, error.message);
    }
  }

  const { error } = await admin.from("chat_participants").delete().eq("org_id", thread.org_id).eq("thread_id", threadId).eq("user_id", userId);
  if (error) throw bad(400, error.message);

  const { count: nextCount, error: nextCountErr } = await admin
    .from("chat_participants")
    .select("*", { count: "exact", head: true })
    .eq("org_id", thread.org_id)
    .eq("thread_id", threadId);
  if (nextCountErr) throw bad(400, nextCountErr.message);

  if ((nextCount ?? 0) === 0) {
    const { data: attachments, error: attachmentErr } = await admin.from("chat_message_attachments").select("path").eq("org_id", thread.org_id).eq("thread_id", threadId);
    if (attachmentErr) throw bad(400, attachmentErr.message);

    const { error: deleteErr } = await admin.from("chat_threads").delete().eq("org_id", thread.org_id).eq("id", threadId);
    if (deleteErr) throw bad(400, deleteErr.message);
    await Promise.all([
      removeStoragePaths(admin.storage, "chat-thread-icons", [thread.icon_path]),
      removeStoragePaths(
        admin.storage,
        "chat-attachments",
        (attachments ?? []).map((attachment) => attachment.path),
      ),
    ]);
  }

  return { ok: true };
});
