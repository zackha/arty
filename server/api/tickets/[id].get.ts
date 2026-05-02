import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";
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
  if (error) {
    if (error.message === "Unauthorized") throw bad(401, error.message);
    if (error.message === "Forbidden") throw bad(403, error.message);
    throw bad(400, error.message);
  }

  const ticket = (data as any[])?.[0];
  if (!ticket) throw bad(404, "Ticket not found");

  const admin = serverSupabaseServiceRole(event);
  const [attachments, commentAttachmentEntries] = await Promise.all([
    addSignedStorageUrls(admin.storage, "ticket-attachments", ticket.attachments ?? []),
    Promise.all(
      Object.entries(ticket.comment_attachments ?? {}).map(async ([commentId, files]) => [
        commentId,
        await addSignedStorageUrls(admin.storage, "ticket-attachments", files as any[]),
      ]),
    ),
  ]);

  return {
    ticket: {
      ...ticket,
      attachments,
      comment_attachments: Object.fromEntries(commentAttachmentEntries),
    },
  };
});
