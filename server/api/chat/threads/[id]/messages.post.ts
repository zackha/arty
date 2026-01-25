// server/api/chat/threads/[id]/messages.post.ts
import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { mustUid, bad } from "~~/server/utils/app";

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const supa = await serverSupabaseClient(event);
  const admin = serverSupabaseServiceRole(event);

  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  const { body } = await readBody<{ body: string }>(event);
  const text = body?.trim();
  if (!text) throw bad(400, "Empty message");

  const { data: me } = await supa.from("users").select("org_id").eq("auth_user_id", uid).maybeSingle();
  if (!me?.org_id) throw bad(404, "User not found");

  // ✅ insert + select (gerçek id’yi geri dön)
  const { data: inserted, error: insErr } = await admin
    .from("chat_messages")
    .insert({
      org_id: me.org_id,
      thread_id: threadId,
      author_id: uid,
      body: text,
    })
    .select("id, author_id, body, created_at")
    .single();

  if (insErr) throw bad(400, insErr.message);

  await admin.from("chat_threads").update({ last_message_at: inserted.created_at }).eq("id", threadId);

  return inserted;
});
