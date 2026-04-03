import type { H3Event } from "h3";
import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";

export const isDmThread = (title?: string | null, count = 0) => !title?.trim() && count < 3;

export const requireChatThread = async (event: H3Event, threadId: string) => {
  const uid = await mustUid(event);
  const supa = await serverSupabaseClient(event);
  const admin = serverSupabaseServiceRole(event);

  const [{ data: mine, error: mineErr }, { data: thread, error: threadErr }, { count, error: countErr }] = await Promise.all([
    supa.from("chat_participants").select("thread_id").eq("thread_id", threadId).eq("user_id", uid).maybeSingle(),
    admin.from("chat_threads").select("id, org_id, created_by, title, icon_path").eq("id", threadId).maybeSingle(),
    admin.from("chat_participants").select("*", { count: "exact", head: true }).eq("thread_id", threadId),
  ]);

  if (mineErr) throw bad(400, mineErr.message);
  if (threadErr) throw bad(400, threadErr.message);
  if (countErr) throw bad(400, countErr.message);
  if (!mine || !thread) throw bad(404, "Thread not found");

  return { uid, supa, admin, thread, count: count ?? 0 };
};
