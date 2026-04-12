import { admin, bad, meLite, mustUid } from "~~/server/lib/app";
import { requireChatThread } from "~~/server/lib/chat";
import { assertTicketAccess, assertTicketAttachmentPaths } from "~~/server/lib/ticket-access";

type UploadPart = { name?: string; filename?: string; type?: string; data: Buffer };

const imageBuckets = new Set<StorageBucket>(["user-avatars", "org-logos", "chat-thread-icons"]);
const imageTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const uid = await mustUid(event);
  const a = admin(event);
  const form = ((await readMultipartFormData(event)) ?? []) as UploadPart[];
  const fileParts = form.filter((part) => part.filename);
  const field = (name: string) => form.find((part) => part.name === name && !part.filename)?.data.toString("utf8").trim() || "";
  const bucket = field("bucket") as StorageBucket;
  const attachments = field("attachments") ? (JSON.parse(field("attachments")) as AttachmentUpload[]) : null;
  const items = attachments ?? [{ path: field("path"), name: fileParts[0]?.filename ?? "", size: fileParts[0]?.data.length ?? 0, mime: fileParts[0]?.type }];
  const chatThreadChecks = new Map<string, ReturnType<typeof requireChatThread>>();
  const ticketChecks = new Map<string, Promise<void>>();

  if (!bucket || !fileParts.length || fileParts.length !== items.length) throw bad(400, "Invalid upload");

  const assertImage = (file: UploadPart) => {
    if (file.data.length > 5 * 1024 * 1024 || !file.type || !imageTypes.has(file.type)) throw bad(400, "Invalid image");
  };

  const assertPath = async (path: string) => {
    const parts = path.split("/");
    if (parts[0] !== me.org_id) throw bad(403, "Forbidden");

    if (bucket === "user-avatars") {
      if (parts.length !== 3 || parts[1] !== uid && me.role !== "manager") throw bad(403, "Forbidden");
      const { data: user, error } = await a.from("users").select("auth_user_id").eq("org_id", me.org_id).eq("auth_user_id", parts[1]!).maybeSingle();
      if (error) throw bad(400, error.message);
      if (!user) throw bad(404, "User not found");
      return;
    }

    if (bucket === "org-logos") {
      if (me.role !== "manager" || parts.length !== 2) throw bad(403, "Forbidden");
      return;
    }

    if (bucket === "chat-thread-icons" || bucket === "chat-attachments") {
      const threadId = parts[1] || "";
      chatThreadChecks.set(threadId, chatThreadChecks.get(threadId) ?? requireChatThread(event, threadId));
      const { uid: threadUid, thread } = await chatThreadChecks.get(threadId)!;
      if (thread.org_id !== me.org_id) throw bad(403, "Forbidden");
      if (bucket === "chat-thread-icons" && (thread.created_by !== threadUid || parts.length !== 3)) throw bad(403, "Forbidden");
      if (bucket === "chat-attachments" && (parts.length !== 4 || !parts[2] || !parts[3])) throw bad(400, "Invalid attachment path");
      return;
    }

    if (bucket === "ticket-attachments") {
      const ticketId = parts[1] || "";
      assertTicketAttachmentPaths(me.org_id, ticketId, [items.find((item) => item.path === path)!], parts[2] === "comments" ? parts[3] : undefined);
      ticketChecks.set(
        ticketId,
        ticketChecks.get(ticketId) ??
          (async () => {
            const { data: ticket, error } = await a.from("tickets").select("id, created_by, assigned_to").eq("org_id", me.org_id).eq("id", ticketId).maybeSingle();
            if (error) throw bad(400, error.message);
            if (!ticket) throw bad(404, "Ticket not found");
            await assertTicketAccess(a, me.org_id, uid, ticket);
          })(),
      );
      await ticketChecks.get(ticketId)!;
      return;
    }

    throw bad(400, "Invalid bucket");
  };

  const uploads = [];
  for (const [index, item] of items.entries()) {
    const file = fileParts[index]!;
    if (imageBuckets.has(bucket)) assertImage(file);
    if (file.data.length !== item.size) throw bad(400, "Invalid upload");
    await assertPath(item.path);
    uploads.push(a.storage.from(bucket).upload(item.path, file.data, { upsert: imageBuckets.has(bucket), contentType: file.type || undefined }));
  }

  const results = await Promise.all(uploads);
  const error = results.find((result) => result.error)?.error;
  if (error) throw bad(400, error.message);

  return { ok: true };
});
