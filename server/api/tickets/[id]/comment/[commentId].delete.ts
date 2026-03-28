import { admin, bad, meLite, mustUid } from "~~/server/lib/app";
import { removeStoragePaths } from "~~/server/lib/storage";
import { assertTicketAccess } from "~~/server/lib/ticket-access";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const uid = await mustUid(event);
  const a = admin(event);

  const ticketId = event.context.params?.id as string;
  const commentId = event.context.params?.commentId as string;

  const { data: ticket, error: tErr } = await a.from("tickets").select("id, created_by, assigned_to").eq("org_id", me.org_id).eq("id", ticketId).maybeSingle();

  if (tErr) throw bad(400, tErr.message);
  if (!ticket) throw bad(404, "Ticket not found");
  await assertTicketAccess(a, me.org_id, uid, ticket);

  const { data: c, error: cErr } = await a.from("ticket_comments").select("id").eq("org_id", me.org_id).eq("ticket_id", ticketId).eq("id", commentId).maybeSingle();

  if (cErr) throw bad(400, cErr.message);
  if (!c) throw bad(404, "Comment not found");

  const { data: atts, error: attErr } = await a.from("ticket_comment_attachments").select("path").eq("org_id", me.org_id).eq("ticket_id", ticketId).eq("comment_id", commentId);

  if (attErr) throw bad(400, attErr.message);

  const paths = (atts ?? []).map((x) => x.path).filter(Boolean);
  await removeStoragePaths(a.storage, "ticket-attachments", paths);

  const { error: delErr } = await a.from("ticket_comments").delete().eq("org_id", me.org_id).eq("ticket_id", ticketId).eq("id", commentId);

  if (delErr) throw bad(400, delErr.message);

  const [{ error: evDelErr1 }, { error: evDelErr2 }] = await Promise.all([
    a.from("ticket_events").delete().eq("org_id", me.org_id).eq("ticket_id", ticketId).eq("type", "comment").eq("payload->>commentId", commentId),
    a.from("ticket_events").delete().eq("org_id", me.org_id).eq("ticket_id", ticketId).eq("type", "comment_updated").eq("payload->>commentId", commentId),
  ]);

  if (evDelErr1) throw bad(400, evDelErr1.message);
  if (evDelErr2) throw bad(400, evDelErr2.message);

  const updatedAt = new Date().toISOString();
  const { error: touchErr } = await a.from("tickets").update({ updated_at: updatedAt }).eq("org_id", me.org_id).eq("id", ticketId);

  if (touchErr) throw bad(400, touchErr.message);

  return { ok: true };
});
