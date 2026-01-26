// server/api/chat/threads/[id]/participants.get.ts
import { serverSupabaseClient } from "#supabase/server";
import { mustUid, bad } from "~~/server/utils/app";

export default defineEventHandler(async (event) => {
  await mustUid(event);
  const supa = await serverSupabaseClient(event);

  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  // 1) thread participant user_id'leri
  const { data: parts, error: pErr } = await supa.from("chat_participants").select("user_id").eq("thread_id", threadId);

  if (pErr) throw bad(400, pErr.message);

  const ids = (parts ?? []).map((x) => x.user_id).filter(Boolean);
  if (!ids.length) return [];

  // 2) public.users tablosundan profil bilgileri
  const { data: users, error: uErr } = await supa.from("users").select("auth_user_id, first_name, last_name, description, avatar_path").in("auth_user_id", ids);

  if (uErr) throw bad(400, uErr.message);

  return users ?? [];
});
