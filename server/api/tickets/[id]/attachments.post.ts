import { admin, bad, body, mustUid, meLite } from "~~/server/lib/app";
import { addSignedTicketAttachmentUrls, assertTicketAccess } from "~~/server/lib/ticket-access";
import { z } from "zod";

const Schema = z.object({
  attachments: z
    .array(
      z.object({
        path: z.string().min(1),
        name: z.string().min(1),
        size: z.number().int().positive().max(1048576),
        mime: z.string().optional(),
      }),
    )
    .min(1),
});

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const uid = await mustUid(event);
  const a = admin(event);

  const ticketId = String(event.context.params?.id || "");
  const b = await body(event, Schema);

  const { data: t, error: tErr } = await a.from("tickets").select("id, created_by, assigned_to").eq("org_id", me.org_id).eq("id", ticketId).maybeSingle();
  if (tErr) throw bad(400, tErr.message);
  if (!t) throw bad(404, "Ticket not found");
  await assertTicketAccess(a, me.org_id, uid, t);

  const rows = b.attachments.map((f) => ({
    org_id: me.org_id,
    ticket_id: ticketId,
    uploader_id: uid,
    path: f.path,
    name: f.name,
    size: f.size,
    mime: f.mime ?? null,
  }));

  const { data: inserted, error: iErr } = await a
    .from("ticket_attachments")
    .insert(rows)
    .select("id, path, name, size, mime, created_at, uploader_id")
    .order("created_at", { ascending: true });

  if (iErr) throw bad(400, iErr.message);

  return { ok: true, attachments: await addSignedTicketAttachmentUrls(a, inserted ?? []) };
});
