import { serverSupabaseClient } from "#supabase/server";
import { admin, bad, meLite, mustUid } from "~~/server/lib/app";
import { addSignedTicketAttachmentUrls } from "~~/server/lib/ticket-access";

export default defineEventHandler(async (event) => {
  const id = event.context.params?.id as string;
  const a = admin(event);

  const uid = await mustUid(event);
  const [me, supa] = await Promise.all([meLite(event, uid), serverSupabaseClient(event)]);

  const [ticketResult, eventsResult, commentsResult, attachmentsResult, commentAttsResult, seenResult] = await Promise.all([
    a
      .from("tickets")
      .select("id, number, title, description, priority, status, created_at, updated_at, created_by, assigned_to, comment_count, attachment_count")
      .eq("org_id", me.org_id)
      .eq("id", id)
      .maybeSingle(),
    a
      .from("ticket_events")
      .select("id, type, actor_id, payload, created_at")
      .eq("org_id", me.org_id)
      .eq("ticket_id", id)
      .neq("type", "comment")
      .neq("type", "seen")
      .order("created_at", { ascending: true }),
    a.from("ticket_comments").select("id, author_id, body, created_at, updated_at").eq("org_id", me.org_id).eq("ticket_id", id).order("created_at", { ascending: true }),
    a.from("ticket_attachments").select("id, path, name, size, mime, created_at, uploader_id").eq("org_id", me.org_id).eq("ticket_id", id).order("created_at", { ascending: true }),
    a
      .from("ticket_comment_attachments")
      .select("id, comment_id, path, name, size, mime, created_at, uploader_id")
      .eq("org_id", me.org_id)
      .eq("ticket_id", id)
      .order("created_at", { ascending: true }),
    (supa as typeof supa & MarkTicketSeenRpc).rpc("mark_ticket_seen", { p_ticket_id: id }),
  ]);

  if (ticketResult.error) throw bad(400, ticketResult.error.message);
  if (!ticketResult.data) throw bad(404, "Ticket not found");
  if (seenResult.error) {
    const msg = seenResult.error.message;
    if (msg === "Unauthorized") throw bad(401, msg);
    if (msg === "Forbidden" || msg.endsWith("not found")) throw bad(403, msg);
    throw bad(400, msg);
  }
  if (eventsResult.error) throw bad(400, eventsResult.error.message);
  if (commentsResult.error) throw bad(400, commentsResult.error.message);
  if (attachmentsResult.error) throw bad(400, attachmentsResult.error.message);
  if (commentAttsResult.error) throw bad(400, commentAttsResult.error.message);

  const [attachmentsWithUrls, commentAttsWithUrls, tsResult] = await Promise.all([
    addSignedTicketAttachmentUrls(a, attachmentsResult.data ?? []),
    addSignedTicketAttachmentUrls(a, commentAttsResult.data ?? []),
    a.from("ticket_events").select("actor_id, created_at").eq("org_id", me.org_id).eq("ticket_id", id).eq("type", "seen").order("created_at", { ascending: true }),
  ]);

  if (tsResult.error) throw bad(400, tsResult.error.message);

  const ticket = ticketResult.data;
  const commentAttachments = Object.create(null) as Record<string, any[]>;
  for (const f of commentAttsWithUrls) {
    (commentAttachments[(f as any).comment_id] ||= []).push(f);
  }
  const ticket_seen_by = (tsResult.data ?? []).filter((r) => r.actor_id !== ticket.created_by && r.actor_id !== uid).map((r) => ({ user_id: r.actor_id, seen_at: r.created_at }));

  return {
    ticket: {
      ...ticket,
      attachments: attachmentsWithUrls,
      comment_attachments: commentAttachments,
      ticket_seen_by,
      comments: (commentsResult.data ?? []).map((x) => ({
        id: x.id,
        type: "comment",
        actor_id: x.author_id,
        created_at: x.created_at,
        updated_at: x.updated_at,
        data: { commentId: x.id, message: x.body },
      })),
      events: (eventsResult.data ?? []).map((x) => ({
        id: x.id,
        type: x.type,
        actor_id: x.actor_id,
        created_at: x.created_at,
        data: x.payload ?? {},
      })),
    },
  };
});
