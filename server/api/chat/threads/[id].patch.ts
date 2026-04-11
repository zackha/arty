import { bad } from "~~/server/lib/app";
import { isDmThread, requireChatThread } from "~~/server/lib/chat";

export default defineEventHandler(async (event) => {
  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  const body = await readBody<{ title?: string; iconPath?: string | null }>(event);
  const nextTitle = body.title?.trim();
  const nextIconPath = typeof body.iconPath === "string" ? body.iconPath.trim() || null : body.iconPath;
  if (!nextTitle && body.iconPath === undefined) throw bad(400, "Boş güncelleme");

  const { admin, thread, count } = await requireChatThread(event, threadId);
  if (isDmThread(thread.title, count)) throw bad(400, "DM düzenlenemez");
  if (nextIconPath) {
    const parts = nextIconPath.split("/");
    if (parts.length !== 3 || parts[0] !== thread.org_id || parts[1] !== threadId || !parts[2]) throw bad(400, "Invalid icon path");
  }
  const { error } = await admin
    .from("chat_threads")
    .update({ ...(body.title !== undefined ? { title: nextTitle || null } : {}), ...(body.iconPath !== undefined ? { icon_path: nextIconPath } : {}) })
    .eq("id", threadId);
  if (error) throw bad(400, error.message);

  return { ok: true };
});
