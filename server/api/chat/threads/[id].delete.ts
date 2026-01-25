// server/api/chat/threads/[id].delete.ts
import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { bad } from "~~/server/utils/app";

export default defineEventHandler(async (event) => {
  const supa = await serverSupabaseClient(event);
  const admin = serverSupabaseServiceRole(event);

  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  // thread var mı + type
  const { data: thread, error: tErr } = await supa.from("chat_threads").select("id, type").eq("id", threadId).maybeSingle();

  if (tErr) throw bad(400, tErr.message);
  if (!thread) throw bad(404, "Thread not found");

  // participant sayısı
  const { count, error: cErr } = await supa.from("chat_participants").select("user_id", { count: "exact", head: true }).eq("thread_id", threadId);

  if (cErr) throw bad(400, cErr.message);

  // grup ise izin verme
  if (thread.type === "group" || (count ?? 0) > 2) {
    throw bad(403, "Group chats cannot be deleted");
  }

  // gerçekten sil (cascade ile mesajlar + participants gider)
  const { error } = await admin.from("chat_threads").delete().eq("id", threadId);

  if (error) throw bad(400, error.message);

  return { ok: true };
});
