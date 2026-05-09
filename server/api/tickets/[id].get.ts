import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { bad, mapRpcError, mustUid } from "~~/server/lib/app";
import { addSignedStorageUrls } from "~~/server/lib/storage";

export default defineEventHandler(async (event) => {
  const idParam = event.context.params?.id as string;
  await mustUid(event);

  const supa = await serverSupabaseClient(event);

  let id = idParam;
  if (/^\d+$/.test(idParam)) {
    const { data: row, error: numErr } = await supa.from("tickets").select("id").eq("number", Number(idParam)).single();
    if (numErr || !row) throw bad(404, "Ticket not found");
    id = (row as any).id;
  }

  const { data, error } = await supa.rpc("get_ticket", { p_ticket_id: id });
  if (error) mapRpcError(error);

  const ticket = (data as any[])?.[0];
  if (!ticket) throw bad(404, "Ticket not found");

  // Tüm attachment'lar için tek batched signed-url isteği (eskiden ticket için 1 + her yorum için 1 ayrı çağrı vardı)
  const admin = serverSupabaseServiceRole(event);
  const ticketAttachments = (ticket.attachments ?? []) as any[];
  const commentAttachmentMap = (ticket.comment_attachments ?? {}) as Record<string, any[]>;
  const flatComments = Object.values(commentAttachmentMap).flat();
  const allWithUrls = await addSignedStorageUrls(admin.storage, "ticket-attachments", [...ticketAttachments, ...flatComments]);

  const attachments = allWithUrls.slice(0, ticketAttachments.length);
  const commentAttachments: Record<string, any[]> = {};
  let cursor = ticketAttachments.length;
  for (const [commentId, files] of Object.entries(commentAttachmentMap)) {
    commentAttachments[commentId] = allWithUrls.slice(cursor, cursor + files.length);
    cursor += files.length;
  }

  return {
    ticket: {
      ...ticket,
      attachments,
      comment_attachments: commentAttachments,
    },
  };
});
