import { admin, bad, body, mustUid, meLite } from "~~/server/utils/app";
import { z } from "zod";

const AddCommentAttachmentsSchema = z.object({
  files: z
    .array(
      z.object({
        path: z.string().min(1),
        fileName: z.string().optional(),
        contentType: z.string().optional(),
        sizeBytes: z.number().int().positive().optional(),
      }),
    )
    .min(1),
});

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const uid = await mustUid(event);
  const a = admin(event);

  const ticketId = event.context.params?.id as string;
  const commentId = event.context.params?.commentId as string;
  if (!ticketId || !commentId) throw bad(400, "Missing id");

  const b = await body(event, AddCommentAttachmentsSchema);

  // comment var mı + bu ticket'a mı ait?
  const { data: c, error: cErr } = await a.from("ticket_comments").select("id, ticket_id").eq("org_id", me.org_id).eq("id", commentId).maybeSingle();

  if (cErr) throw bad(400, cErr.message);
  if (!c) throw bad(404, "Comment not found");
  if (c.ticket_id !== ticketId) throw bad(400, "Comment not in this ticket");

  const rows = b.files.map((f) => ({
    org_id: me.org_id,
    comment_id: commentId,
    uploader_id: uid,
    path: f.path,
    file_name: f.fileName ?? null,
    content_type: f.contentType ?? null,
    size_bytes: f.sizeBytes ?? null,
  }));

  const { error } = await a.from("comment_attachments").insert(rows);
  if (error) throw bad(400, error.message);

  return { ok: true };
});
