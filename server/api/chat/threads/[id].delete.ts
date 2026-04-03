import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  const supa = await serverSupabaseClient(event);
  const { data: part, error: partErr } = await supa.from("chat_participants").select("thread_id").eq("thread_id", threadId).eq("user_id", uid).maybeSingle();
  if (partErr) throw bad(400, partErr.message);
  if (!part) throw bad(404, "Thread not found");

  const admin = serverSupabaseServiceRole(event);
  const { error } = await admin.from("chat_threads").delete().eq("id", threadId);
  if (error) throw bad(400, error.message);

  return { ok: true };
});
