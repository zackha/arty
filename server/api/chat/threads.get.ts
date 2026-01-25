// server/api/chat/threads.get.ts
import { serverSupabaseClient } from "#supabase/server";
import { mustUid, bad } from "~~/server/utils/app";

type ThreadRow = {
  id: string;
  org_id: string;
  type: "dm" | "group";
  title: string | null;
  last_message_at: string | null;
  created_at: string;
};

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const supa = await serverSupabaseClient(event);

  // 1) kullanıcının thread'leri (last_read_at dahil)
  const { data: parts, error: partsErr } = await supa
    .from("chat_participants")
    .select(
      `
      thread_id,
      last_read_at,
      chat_threads (
        id, org_id, type, title, last_message_at, created_at
      )
    `,
    )
    .eq("user_id", uid)
    .order("last_message_at", { foreignTable: "chat_threads", ascending: false });

  if (partsErr) throw bad(400, partsErr.message);

  const threadRows = (parts ?? []).map((x: any) => ({ thread: x.chat_threads as ThreadRow, last_read_at: x.last_read_at as string | null })).filter((x) => x.thread?.id);

  const threadIds = threadRows.map((x) => x.thread.id);
  if (!threadIds.length) return [];

  // 2) thread'lerin tüm participants user_id'leri
  const { data: allParts, error: apErr } = await supa.from("chat_participants").select("thread_id, user_id").in("thread_id", threadIds);

  if (apErr) throw bad(400, apErr.message);

  const byThread = new Map<string, string[]>();
  for (const p of allParts ?? []) {
    const arr = byThread.get(p.thread_id) ?? [];
    arr.push(p.user_id);
    byThread.set(p.thread_id, arr);
  }

  // 3) gerekli tüm user kayıtları (isim için)
  const userIds = Array.from(new Set((allParts ?? []).map((x) => x.user_id)));
  const { data: users, error: uErr } = await supa.from("users").select("auth_user_id, first_name, last_name, avatar_path").in("auth_user_id", userIds);

  if (uErr) throw bad(400, uErr.message);

  const nameMap = new Map<string, string>();
  const avatarMap = new Map<string, string | null>();
  for (const u of users ?? []) {
    nameMap.set(u.auth_user_id, `${u.first_name} ${u.last_name}`.trim());
    avatarMap.set(u.auth_user_id, u.avatar_path ?? null);
  }

  const displayTitle = (t: ThreadRow) => {
    // title varsa direkt kullan
    if (t.title?.trim()) return t.title.trim();

    const ids = (byThread.get(t.id) ?? []).filter(Boolean);
    const others = ids.filter((x) => x !== uid);

    if (t.type === "dm") {
      const other = others[0];
      return other ? (nameMap.get(other) ?? "DM") : "DM";
    }

    // group: ilk 3 ismi birleştir
    const names = others.map((id) => nameMap.get(id) ?? "Birisi").slice(0, 3);
    return names.length ? names.join(", ") : "Grup";
  };

  // 4) son mesaj preview (tek sorgu)
  const { data: lastMsgs, error: lmErr } = await supa
    .from("chat_messages")
    .select("thread_id, body, created_at")
    .in("thread_id", threadIds)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (lmErr) throw bad(400, lmErr.message);

  // thread başına ilk (en yeni) mesajı al
  const lastMsgMap = new Map<string, { body: string; created_at: string }>();
  for (const m of lastMsgs ?? []) {
    if (!lastMsgMap.has(m.thread_id)) {
      lastMsgMap.set(m.thread_id, { body: m.body, created_at: m.created_at });
    }
  }

  // 4) unread (Aşama 5) – minimal ama doğru
  const result = await Promise.all(
    threadRows.map(async ({ thread, last_read_at }) => {
      const since = last_read_at ?? "1970-01-01";

      const { count } = await supa.from("chat_messages").select("id", { count: "exact", head: true }).eq("thread_id", thread.id).gt("created_at", since);

      const last = lastMsgMap.get(thread.id);

      const ids = (byThread.get(thread.id) ?? []).filter((x) => x !== uid);
      const avatar_paths = ids
        .map((id) => avatarMap.get(id) ?? null)
        .filter(Boolean)
        .slice(0, 3);

      return {
        ...thread,
        display_title: displayTitle(thread),
        last_message_body: last?.body ?? "",
        avatar_paths,
        unread: count ?? 0,
      };
    }),
  );

  return result;
});
