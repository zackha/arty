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
  const files = form.filter((part) => part.filename);
  const field = (name: string) =>
    form
      .find((part) => part.name === name && !part.filename)
      ?.data.toString("utf8")
      .trim() || "";
  const bucket = field("bucket") as StorageBucket;
  const attachments = field("attachments");
  let items: AttachmentUpload[];
  if (attachments) {
    try {
      items = JSON.parse(attachments) as AttachmentUpload[];
    } catch {
      throw bad(400, "Invalid attachments payload");
    }
  } else {
    items = [{ path: field("path"), name: files[0]?.filename ?? "", size: files[0]?.data.length ?? 0, mime: files[0]?.type }];
  }

  const chatChecks = new Map<string, ReturnType<typeof requireChatThread>>();
  const ticketChecks = new Map<string, Promise<void>>();

  if (!bucket || !files.length || files.length !== items.length) throw bad(400, "Invalid upload");

  for (const [i, item] of items.entries()) {
    const file = files[i]!;
    const parts = item.path.split("/");

    if (imageBuckets.has(bucket) && (file.data.length > 5 * 1024 * 1024 || !file.type || !imageTypes.has(file.type))) {
      throw bad(400, "Invalid image");
    }

    if (file.data.length !== item.size) throw bad(400, "Invalid upload");
    if (parts[0] !== me.org_id) throw bad(403, "Forbidden");

    if (bucket === "user-avatars") {
      if ((parts.length !== 3 || parts[1] !== uid) && me.role !== "manager") throw bad(403, "Forbidden");
      const { data: user, error } = await a.from("users").select("auth_user_id").eq("org_id", me.org_id).eq("auth_user_id", parts[1]!).maybeSingle();
      if (error) throw bad(400, error.message);
      if (!user) throw bad(404, "User not found");
    } else if (bucket === "org-logos") {
      if (me.role !== "manager" || parts.length !== 2) throw bad(403, "Forbidden");
    } else if (bucket === "chat-thread-icons" || bucket === "chat-attachments") {
      const threadId = parts[1] || "";
      chatChecks.set(threadId, chatChecks.get(threadId) ?? requireChatThread(event, threadId));
      const { uid: threadUid, thread } = await chatChecks.get(threadId)!;
      if (thread.org_id !== me.org_id) throw bad(403, "Forbidden");
      if (bucket === "chat-thread-icons" && (thread.created_by !== threadUid || parts.length !== 3)) throw bad(403, "Forbidden");
      if (bucket === "chat-attachments" && (parts.length !== 4 || !parts[2] || !parts[3])) throw bad(400, "Invalid attachment path");
    } else if (bucket === "ticket-attachments") {
      const ticketId = parts[1] || "";
      assertTicketAttachmentPaths(me.org_id, ticketId, [item], parts[2] === "comments" ? parts[3] : undefined);
      ticketChecks.set(
        ticketId,
        ticketChecks.get(ticketId) ??
          (async () => {
            const { data: ticket, error } = await a.from("tickets").select("id").eq("org_id", me.org_id).eq("id", ticketId).maybeSingle();
            if (error) throw bad(400, error.message);
            if (!ticket) throw bad(404, "Ticket not found");
            await assertTicketAccess(event, ticketId);
          })(),
      );
      await ticketChecks.get(ticketId)!;
    } else {
      throw bad(400, "Invalid bucket");
    }
  }

  const results = await Promise.all(
    items.map((item, i) =>
      a.storage.from(bucket).upload(item.path, files[i]!.data, {
        upsert: imageBuckets.has(bucket),
        contentType: files[i]!.type || undefined,
      }),
    ),
  );

  const error = results.find((result) => result.error)?.error;
  if (error) throw bad(400, error.message);

  return { ok: true };
});
