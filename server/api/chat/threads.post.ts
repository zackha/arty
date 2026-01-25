// server/api/chat/threads.post.ts
import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { bad, mustUid } from "~~/server/utils/app";

type Body = {
  type?: "dm" | "group";
  title?: string;
  participantIds: string[]; // karşı taraf(lar) - auth.users.id
};

const uniq = (arr: string[]) => Array.from(new Set(arr));

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const body = (await readBody(event)) as Body;

  const type: "dm" | "group" = body.type ?? "dm";
  const otherIds = uniq((body.participantIds ?? []).filter(Boolean).filter((x) => x !== uid));

  if (type === "dm" && otherIds.length !== 1) throw bad(400, "DM için 1 kullanıcı seç");
  if (type === "group" && otherIds.length < 2) throw bad(400, "Grup için en az 2 kullanıcı seç");

  // 1) Me (org_id)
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

  // 3) DM ise: aynı iki kişiyle thread var mı?
  if (type === "dm") {
    const other = otherIds[0];
    if (!other) throw bad(400, "DM için 1 kullanıcı seç");

    // benim katıldığım dm thread'ler
    const { data: myThreads, error: mtErr } = await admin.from("chat_participants").select("thread_id").eq("user_id", uid);

    if (mtErr) throw bad(400, mtErr.message);

    const threadIds = (myThreads ?? []).map((x) => x.thread_id);
    if (threadIds.length) {
      const { data: parts, error: pErr } = await admin.from("chat_participants").select("thread_id, user_id").in("thread_id", threadIds);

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

  // 4) Thread oluştur
  const title = type === "group" ? (body.title ?? "").trim().slice(0, 120) : null;

  const { data: thread, error: tErr } = await admin
    .from("chat_threads")
    .insert({ org_id: orgId, created_by: uid, type, title })
    .select("id, org_id, type, title, created_at, last_message_at")
    .single();

  if (tErr) throw bad(400, tErr.message);

  // 5) Participants ekle (me + others)
  const participantIds = [uid, ...otherIds];
  const rows = participantIds.map((id) => ({ thread_id: thread.id, user_id: id }));

  const { error: pErr } = await admin.from("chat_participants").insert(rows);
  if (pErr) throw bad(400, pErr.message);

  return { ...thread, reused: false };
});
