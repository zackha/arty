import type { H3Event } from "h3";
import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";
import { addSignedStorageUrls } from "~~/server/lib/storage";

export const isDmThread = (title?: string | null, count = 0) => !title?.trim() && count < 3;

const attachmentsOf = (value: unknown) => (Array.isArray(value) ? (value as Array<{ path?: string | null }>) : []);

export const addSignedChatMessageAttachments = async <T extends { attachments?: unknown }>(storage: any, messages: T[] = []) =>
  Promise.all(messages.map(async (message) => ({ ...message, attachments: await addSignedStorageUrls(storage, "chat-attachments", attachmentsOf(message.attachments)) })));

export const requireChatThread = async (event: H3Event, threadId: string) => {
  const uid = await mustUid(event);
  const supa = await serverSupabaseClient(event);
  const admin = serverSupabaseServiceRole(event);

  const { data: thread, error: threadErr } = await admin.from("chat_threads").select("id, org_id, created_by, title, icon_path").eq("id", threadId).maybeSingle();
  if (threadErr) throw bad(400, threadErr.message);
  if (!thread) throw bad(404, "Thread not found");

  const [{ data: mine, error: mineErr }, { count, error: countErr }] = await Promise.all([
    supa.from("chat_participants").select("thread_id").eq("org_id", thread.org_id).eq("thread_id", threadId).eq("user_id", uid).maybeSingle(),
    admin.from("chat_participants").select("*", { count: "exact", head: true }).eq("org_id", thread.org_id).eq("thread_id", threadId),
  ]);

  if (mineErr) throw bad(400, mineErr.message);
  if (countErr) throw bad(400, countErr.message);
  if (!mine) throw bad(404, "Thread not found");

  return { uid, supa, admin, thread, count: count ?? 0 };
};
