import { admin, bad, meLite, mustUid } from "~~/server/lib/app";
import { requireChatThread } from "~~/server/lib/chat";
import { assertTicketAccess } from "~~/server/lib/ticket-access";
import { removeStoragePaths } from "~~/server/lib/storage";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const uid = await mustUid(event);
  const a = admin(event);
  const b = await readBody<{ bucket?: StorageBucket; paths?: string[] }>(event);
  const paths = [...new Set((b.paths ?? []).filter(Boolean))];
  if (!b.bucket || !paths.length) return { ok: true };

  for (const path of paths) {
    const parts = path.split("/");
    if (parts[0] !== me.org_id) throw bad(403, "Forbidden");
    if (b.bucket === "user-avatars" && parts[1] !== uid && me.role !== "manager") throw bad(403, "Forbidden");
    else if (b.bucket === "org-logos" && me.role !== "manager") throw bad(403, "Forbidden");
    else if (b.bucket === "chat-thread-icons" || b.bucket === "chat-attachments") {
      const { uid: threadUid, thread } = await requireChatThread(event, parts[1] || "");
      if (b.bucket === "chat-thread-icons" && thread.created_by !== threadUid) throw bad(403, "Forbidden");
    } else if (b.bucket === "ticket-attachments") {
      const { data: ticket, error } = await a.from("tickets").select("id, created_by, assigned_to").eq("org_id", me.org_id).eq("id", parts[1] || "").maybeSingle();
      if (error) throw bad(400, error.message);
      if (!ticket) throw bad(404, "Ticket not found");
      await assertTicketAccess(a, me.org_id, uid, ticket);
    } else throw bad(400, "Invalid bucket");
  }

  await removeStoragePaths(a.storage, b.bucket, paths);
  return { ok: true };
});
