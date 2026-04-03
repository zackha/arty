import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  const { userId } = await readBody<{ userId?: string }>(event);
  if (!userId) throw bad(400, "Kullanıcı gerekli");

  const supa = await serverSupabaseClient(event);
  const { data: mine, error: mineErr } = await supa.from("chat_participants").select("thread_id").eq("thread_id", threadId).eq("user_id", uid).maybeSingle();
  if (mineErr) throw bad(400, mineErr.message);
  if (!mine) throw bad(404, "Thread not found");

  const { data: me, error: meErr } = await supa.from("users").select("org_id").eq("auth_user_id", uid).maybeSingle();
  if (meErr) throw bad(400, meErr.message);
  if (!me?.org_id) throw bad(404, "User not found");

  const { data: member, error: memberErr } = await supa.from("users").select("auth_user_id").eq("org_id", me.org_id).eq("auth_user_id", userId).maybeSingle();
  if (memberErr) throw bad(400, memberErr.message);
  if (!member) throw bad(400, "Kullanıcı org içinde değil");

  const { data: existing, error: existingErr } = await supa.from("chat_participants").select("thread_id").eq("thread_id", threadId).eq("user_id", userId).maybeSingle();
  if (existingErr) throw bad(400, existingErr.message);
  if (existing) return { ok: true };

  const admin = serverSupabaseServiceRole(event);
  const { error } = await admin.from("chat_participants").insert({ thread_id: threadId, user_id: userId });
  if (error) throw bad(400, error.message);

  return { ok: true };
});
