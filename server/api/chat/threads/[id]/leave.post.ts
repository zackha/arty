// server/api/chat/threads/[id]/leave.post.ts
import { serverSupabaseClient } from "#supabase/server";
import { mustUid, bad } from "~~/server/utils/app";

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const supa = await serverSupabaseClient(event);

  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  // sadece group’ta çıkma (istersen dm için de izin verilebilir)
  const { data: t, error: tErr } = await supa.from("chat_threads").select("type").eq("id", threadId).maybeSingle();
  if (tErr) throw bad(400, tErr.message);
  if (!t) throw bad(404, "Thread not found");
  if (t.type !== "group") throw bad(400, "Only group can be left");

  const { error } = await supa.from("chat_participants").delete().eq("thread_id", threadId).eq("user_id", uid);
  if (error) throw bad(400, error.message);

  return { ok: true };
});
