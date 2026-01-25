// server/api/chat/threads/[id].delete.ts
import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { bad } from "~~/server/utils/app";

export default defineEventHandler(async (event) => {
  const supa = await serverSupabaseClient(event);
  const admin = serverSupabaseServiceRole(event);

  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  const { data: thread, error: tErr } = await supa.from("chat_threads").select("id, type").eq("id", threadId).maybeSingle();

  if (tErr) throw bad(400, tErr.message);
  if (!thread) throw bad(404, "Thread not found");

  // dm ise: önceki kuralın (2 kişi) aynen kalsın
  if (thread.type === "dm") {
    const { count, error: cErr } = await supa.from("chat_participants").select("user_id", { count: "exact", head: true }).eq("thread_id", threadId);

    if (cErr) throw bad(400, cErr.message);
    if ((count ?? 0) > 2) throw bad(403, "DM delete blocked");
  }

  const { error } = await admin.from("chat_threads").delete().eq("id", threadId);
  if (error) throw bad(400, error.message);

  return { ok: true };
});
