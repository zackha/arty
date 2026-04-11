// server/api/chat/threads.post.ts
import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";

const uniq = (arr: string[]) => Array.from(new Set(arr));

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const body = await readBody<{ participantIds?: string[]; title?: string; iconPath?: string | null }>(event);
  const otherIds = uniq((body.participantIds ?? []).filter(Boolean).filter((x) => x !== uid));
  const title = otherIds.length > 1 ? body.title?.trim() || null : null;
  const iconPath = otherIds.length > 1 ? body.iconPath?.trim() || null : null;
  if (!otherIds.length) throw bad(400, "En az 1 kullanıcı seç");

  const supa = await serverSupabaseClient(event);
  const { data: me, error: meErr } = await supa.from("users").select("org_id").eq("auth_user_id", uid).maybeSingle();
  if (meErr) throw bad(400, meErr.message);
  if (!me?.org_id) throw bad(404, "User not found");

  const orgId = me.org_id as string;

  // 2) Hedef kullanıcılar aynı org mu?
  const { data: members, error: memErr } = await supa.from("users").select("auth_user_id").eq("org_id", orgId).in("auth_user_id", otherIds);

  if (memErr) throw bad(400, memErr.message);
  if ((members?.length ?? 0) !== otherIds.length) throw bad(400, "Seçilen kullanıcı(lar) org içinde değil");

  const admin = serverSupabaseServiceRole(event);
  const other = otherIds[0];

  if (otherIds.length === 1 && other) {
    const { data: myThreads, error: mtErr } = await admin.from("chat_participants").select("thread_id").eq("org_id", orgId).eq("user_id", uid);
    if (mtErr) throw bad(400, mtErr.message);

    const threadIds = (myThreads ?? []).map((x) => x.thread_id);
    if (threadIds.length) {
      const { data: parts, error: pErr } = await admin.from("chat_participants").select("thread_id, user_id").eq("org_id", orgId).in("thread_id", threadIds);
      if (pErr) throw bad(400, pErr.message);

      const map = new Map<string, Set<string>>();
      for (const p of parts ?? []) {
        if (!map.has(p.thread_id)) map.set(p.thread_id, new Set());
        map.get(p.thread_id)!.add(p.user_id);
      }

      for (const [threadId, users] of map.entries()) {
        if (users.size === 2 && users.has(uid) && users.has(other)) {
          return { id: threadId, reused: true };
        }
      }
    }
  }

  const { data: thread, error: tErr } = await admin.from("chat_threads").insert({ org_id: orgId, created_by: uid, title, icon_path: iconPath }).select("id").single();

  if (tErr) throw bad(400, tErr.message);

  const participantIds = [uid, ...otherIds];
  const rows = participantIds.map((id) => ({ org_id: orgId, thread_id: thread.id, user_id: id }));

  const { error: pErr } = await admin.from("chat_participants").insert(rows);
  if (pErr) throw bad(400, pErr.message);

  return { id: thread.id, reused: false };
});
