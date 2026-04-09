// server/api/chat/threads.get.ts
import { serverSupabaseClient } from "#supabase/server";
import { mustUid, bad } from "~~/server/lib/app";

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const supa = await serverSupabaseClient(event);

  const { data: parts, error: partsErr } = await supa
    .from("chat_participants")
    .select(
      `
      thread_id,
      chat_threads (
        id, org_id, created_by, title, icon_path, last_message_at, created_at
      )
    `,
    )
    .eq("user_id", uid)
    .order("last_message_at", { foreignTable: "chat_threads", ascending: false });

  if (partsErr) throw bad(400, partsErr.message);

  const threadRows = (parts ?? []).map((x: any) => x.chat_threads as ChatThreadRow).filter((x) => x?.id);

  const threadIds = threadRows.map((x) => x.id);
  if (!threadIds.length) return [];

  const { data: allParts, error: apErr } = await supa.from("chat_participants").select("thread_id, user_id, last_read_at").in("thread_id", threadIds);

  if (apErr) throw bad(400, apErr.message);

  const byThread = new Map<string, string[]>();
  for (const p of allParts ?? []) {
    const arr = byThread.get(p.thread_id) ?? [];
    arr.push(p.user_id);
    byThread.set(p.thread_id, arr);
  }

  const userIds = Array.from(new Set((allParts ?? []).map((x) => x.user_id)));
  const { data: users, error: uErr } = await supa.from("users").select("auth_user_id, first_name, last_name").in("auth_user_id", userIds);

  if (uErr) throw bad(400, uErr.message);

  const nameMap = new Map<string, string>();
  for (const u of users ?? []) {
    nameMap.set(u.auth_user_id, `${u.first_name} ${u.last_name}`.trim());
  }

  const displayTitle = (t: ChatThreadRow) => {
    if (t.title?.trim()) return t.title.trim();
    const ids = (byThread.get(t.id) ?? []).filter(Boolean);
    const others = ids.filter((x) => x !== uid);
    if (others.length <= 1) {
      const other = others[0];
      return other ? (nameMap.get(other) ?? "DM") : "DM";
    }
    const names = others.map((id) => nameMap.get(id) ?? "Birisi").slice(0, 3);
    return names.length ? names.join(", ") : "Sohbet";
  };

  const { data: lastMsgs, error: lmErr } = await supa
    .from("chat_messages")
    .select("thread_id, author_id, body, attachments, created_at")
    .in("thread_id", threadIds)
    .order("created_at", { ascending: false });

  if (lmErr) throw bad(400, lmErr.message);

  const previewOf = (message?: { body?: string | null; attachments?: unknown }) => `${message?.body ?? ""}`.trim() || (Array.isArray(message?.attachments) && message.attachments.length ? "Ekli mesaj" : "");

  const myReadMap = new Map<string, string>();
  for (const part of allParts ?? []) {
    if (part.user_id === uid && part.last_read_at) myReadMap.set(part.thread_id, part.last_read_at);
  }

  const lastMsgMap = new Map<string, { author_id: string; body: string; attachments?: unknown; created_at: string }>();
  for (const m of lastMsgs ?? []) {
    if (!lastMsgMap.has(m.thread_id)) {
      lastMsgMap.set(m.thread_id, { author_id: m.author_id, body: m.body, attachments: m.attachments, created_at: m.created_at });
    }
  }

  return threadRows.map((thread) => ({
    ...thread,
    display_title: displayTitle(thread),
    unread_count: (lastMsgs ?? []).filter(
      (item) => item.thread_id === thread.id && item.author_id !== uid && (!myReadMap.get(thread.id) || myReadMap.get(thread.id)! < item.created_at),
    ).length,
    last_message_body: previewOf(lastMsgMap.get(thread.id)),
    participant_user_ids: (byThread.get(thread.id) ?? []).filter((id) => id !== uid),
  }));
});
