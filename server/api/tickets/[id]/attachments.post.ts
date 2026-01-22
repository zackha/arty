import { admin, bad, body, mustUid, meLite } from "~~/server/utils/app";
import { z } from "zod";

const AddTicketAttachmentsSchema = z.object({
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
  if (!ticketId) throw bad(400, "Missing ticket id");

  const b = await body(event, AddTicketAttachmentsSchema);

  // Ticket var mı?
  const { data: ticket, error: tErr } = await a.from("tickets").select("id").eq("org_id", me.org_id).eq("id", ticketId).maybeSingle();

  if (tErr) throw bad(400, tErr.message);
  if (!ticket) throw bad(404, "Ticket not found");

  const rows = b.files.map((f) => ({
    org_id: me.org_id,
    ticket_id: ticketId,
    uploader_id: uid,
    path: f.path,
    file_name: f.fileName ?? null,
    content_type: f.contentType ?? null,
    size_bytes: f.sizeBytes ?? null,
  }));

  const { error } = await a.from("ticket_attachments").insert(rows);
  if (error) throw bad(400, error.message);

  return { ok: true };
});
