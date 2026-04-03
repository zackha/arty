import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  const body = await readBody<{ title?: string; iconPath?: string | null }>(event);
  const nextTitle = body.title?.trim();
  const nextIconPath = typeof body.iconPath === "string" ? body.iconPath.trim() || null : body.iconPath;
  if (!nextTitle && body.iconPath === undefined) throw bad(400, "Boş güncelleme");

  const supa = await serverSupabaseClient(event);
  const { data: mine, error: mineErr } = await supa.from("chat_participants").select("thread_id").eq("thread_id", threadId).eq("user_id", uid).maybeSingle();
  if (mineErr) throw bad(400, mineErr.message);
  if (!mine) throw bad(404, "Thread not found");

  const [{ data: thread, error: threadErr }, { count, error: countErr }] = await Promise.all([
    supa.from("chat_threads").select("title").eq("id", threadId).maybeSingle(),
    supa.from("chat_participants").select("*", { count: "exact", head: true }).eq("thread_id", threadId),
  ]);
  if (countErr) throw bad(400, countErr.message);
  if (threadErr) throw bad(400, threadErr.message);
  if (!thread?.title?.trim() && (count ?? 0) < 3) throw bad(400, "DM düzenlenemez");

  const admin = serverSupabaseServiceRole(event);
  const { error } = await admin
    .from("chat_threads")
    .update({ ...(body.title !== undefined ? { title: nextTitle || null } : {}), ...(body.iconPath !== undefined ? { icon_path: nextIconPath } : {}) })
    .eq("id", threadId);
  if (error) throw bad(400, error.message);

  return { ok: true };
});
