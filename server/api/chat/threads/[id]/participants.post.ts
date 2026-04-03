import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  const { userId } = await readBody<{ userId?: string }>(event);
  if (!userId || userId === uid) throw bad(400, "Gecersiz kullanici");

  const supa = await serverSupabaseClient(event);
  const admin = serverSupabaseServiceRole(event);

  const [{ data: mine, error: mineErr }, { data: thread, error: threadErr }, { count, error: countErr }] = await Promise.all([
    supa.from("chat_participants").select("thread_id").eq("thread_id", threadId).eq("user_id", uid).maybeSingle(),
    admin.from("chat_threads").select("org_id, created_by, title").eq("id", threadId).maybeSingle(),
    admin.from("chat_participants").select("*", { count: "exact", head: true }).eq("thread_id", threadId),
  ]);

  if (mineErr) throw bad(400, mineErr.message);
  if (threadErr) throw bad(400, threadErr.message);
  if (countErr) throw bad(400, countErr.message);
  if (!mine || !thread) throw bad(404, "Thread not found");
  if (!thread.title?.trim() && (count ?? 0) < 3) throw bad(400, "DM'ye uye eklenemez. Yeni grup olustur.");
  if (thread.created_by !== uid) throw bad(403, "Sadece grup olusturan uye ekleyebilir.");

  const [{ data: member, error: memberErr }, { data: existing, error: existingErr }] = await Promise.all([
    admin.from("users").select("auth_user_id").eq("org_id", thread.org_id).eq("auth_user_id", userId).maybeSingle(),
    admin.from("chat_participants").select("thread_id").eq("thread_id", threadId).eq("user_id", userId).maybeSingle(),
  ]);

  if (memberErr) throw bad(400, memberErr.message);
  if (existingErr) throw bad(400, existingErr.message);
  if (!member) throw bad(400, "Kullanici org icinde degil");
  if (existing) return { ok: true };

  const { error } = await admin.from("chat_participants").insert({ thread_id: threadId, user_id: userId });
  if (error) throw bad(400, error.message);

  return { ok: true };
});
