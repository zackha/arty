import { admin, bad, meLite, mustUid } from "~~/server/lib/app";
import { requireChatThread } from "~~/server/lib/chat";
import { assertTicketAccess } from "~~/server/lib/ticket-access";
import { removeStoragePaths } from "~~/server/lib/storage";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const uid = await mustUid(event);
  const a = admin(event);
  const { bucket, paths: input } = await readBody<{ bucket?: StorageBucket; paths?: string[] }>(event);
  const paths = [...new Set(input?.filter(Boolean) ?? [])];

  if (!bucket || !paths.length) return { ok: true };
  if (!["user-avatars", "org-logos", "chat-thread-icons", "chat-attachments", "ticket-attachments"].includes(bucket)) throw bad(400, "Invalid bucket");

  const chatChecks = new Map<string, ReturnType<typeof requireChatThread>>();

  for (const path of paths) {
    const [, id] = path.split("/");

    if (!path.startsWith(`${me.org_id}/`)) throw bad(403, "Forbidden");

    if (bucket === "user-avatars") {
      if (id !== uid && me.role !== "manager") throw bad(403, "Forbidden");
      continue;
    }

    if (bucket === "org-logos") {
      if (me.role !== "manager") throw bad(403, "Forbidden");
      continue;
    }

    if (bucket === "chat-thread-icons" || bucket === "chat-attachments") {
      const threadId = id || "";
      chatChecks.set(threadId, chatChecks.get(threadId) ?? requireChatThread(event, threadId));
      const { uid: threadUid, thread } = await chatChecks.get(threadId)!;
      if (bucket === "chat-thread-icons" && thread.created_by !== threadUid) throw bad(403, "Forbidden");
      continue;
    }

    const { data: ticket, error } = await a
      .from("tickets")
      .select("id, created_by, assigned_to")
      .eq("org_id", me.org_id)
      .eq("id", id || "")
      .maybeSingle();

    if (error) throw bad(400, error.message);
    if (!ticket) throw bad(404, "Ticket not found");

    await assertTicketAccess(event, id || "");
  }

  await removeStoragePaths(a.storage, bucket, paths);
  return { ok: true };
});
