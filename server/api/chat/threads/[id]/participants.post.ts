import { bad } from "~~/server/lib/app";
import { isDmThread, requireChatThread } from "~~/server/lib/chat";

export default defineEventHandler(async (event) => {
  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  const { userId } = await readBody<{ userId?: string }>(event);
  const { uid, admin, thread, count } = await requireChatThread(event, threadId);
  if (!userId || userId === uid) throw bad(400, "Gecersiz kullanici");
  if (isDmThread(thread.title, count)) throw bad(400, "DM'ye uye eklenemez. Yeni grup olustur.");
  if (thread.created_by !== uid) throw bad(403, "Sadece grup olusturan uye ekleyebilir.");

  const [{ data: member, error: memberErr }, { data: existing, error: existingErr }] = await Promise.all([
    admin.from("users").select("auth_user_id").eq("org_id", thread.org_id).eq("auth_user_id", userId).maybeSingle(),
    admin.from("chat_participants").select("thread_id").eq("org_id", thread.org_id).eq("thread_id", threadId).eq("user_id", userId).maybeSingle(),
  ]);

  if (memberErr) throw bad(400, memberErr.message);
  if (existingErr) throw bad(400, existingErr.message);
  if (!member) throw bad(400, "Kullanici org icinde degil");
  if (existing) return { ok: true };

  const { error } = await admin.from("chat_participants").insert({ org_id: thread.org_id, thread_id: threadId, user_id: userId });
  if (error) throw bad(400, error.message);

  return { ok: true };
});
