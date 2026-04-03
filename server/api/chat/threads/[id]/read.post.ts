import { serverSupabaseServiceRole } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  const admin = serverSupabaseServiceRole(event);
  const { error } = await admin.from("chat_participants").update({ last_read_at: new Date().toISOString() }).eq("thread_id", threadId).eq("user_id", uid);
  if (error) throw bad(400, error.message);

  return { ok: true };
});
