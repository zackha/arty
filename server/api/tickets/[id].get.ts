import { serverSupabaseClient } from "#supabase/server";
import { admin, bad, meLite, mustUid } from "~~/server/lib/app";
import { addSignedTicketAttachmentUrls, assertTicketAccess } from "~~/server/lib/ticket-access";

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const me = await meLite(event, uid);
  const a = admin(event);
  const supa = await serverSupabaseClient(event);

  const id = event.context.params?.id as string;

  const { data: ticket, error: tErr } = await a
    .from("tickets")
    .select("id, number, title, description, priority, status, created_at, updated_at, created_by, assigned_to, comment_count, attachment_count")
    .eq("org_id", me.org_id)
    .eq("id", id)
    .maybeSingle();

  if (tErr) throw bad(400, tErr.message);
  if (!ticket) throw bad(404, "Ticket not found");
  await assertTicketAccess(a, me.org_id, uid, ticket);

  const [{ data: events, error: eErr }, { data: comments, error: cErr }, { data: attachments, error: attErr }, { data: commentAtts, error: caErr }, { error: seenErr }] =
    await Promise.all([
      a
        .from("ticket_events")
        .select("id, type, actor_id, payload, created_at")
        .eq("org_id", me.org_id)
        .eq("ticket_id", id)
        .neq("type", "comment")
        .neq("type", "seen")
        .order("created_at", { ascending: true }),
      a.from("ticket_comments").select("id, author_id, body, created_at, updated_at").eq("org_id", me.org_id).eq("ticket_id", id).order("created_at", { ascending: true }),
      a
        .from("ticket_attachments")
        .select("id, path, name, size, mime, created_at, uploader_id")
        .eq("org_id", me.org_id)
        .eq("ticket_id", id)
        .order("created_at", { ascending: true }),
      a
        .from("ticket_comment_attachments")
        .select("id, comment_id, path, name, size, mime, created_at, uploader_id")
        .eq("org_id", me.org_id)
        .eq("ticket_id", id)
        .order("created_at", { ascending: true }),
      uid !== ticket.created_by ? (supa as typeof supa & MarkTicketSeenRpc).rpc("mark_ticket_seen", { p_ticket_id: id }) : Promise.resolve({ error: null }),
    ]);

  if (eErr) throw bad(400, eErr.message);
  if (cErr) throw bad(400, cErr.message);
  if (attErr) throw bad(400, attErr.message);
  if (caErr) throw bad(400, caErr.message);
  if (seenErr) throw bad(400, seenErr.message);

  const [attachmentsWithUrls, commentAttsWithUrls, { data: ts, error: tsErr }] = await Promise.all([
    addSignedTicketAttachmentUrls(a, attachments ?? []),
    addSignedTicketAttachmentUrls(a, commentAtts ?? []),
    a.from("ticket_events").select("actor_id, created_at").eq("org_id", me.org_id).eq("ticket_id", id).eq("type", "seen").order("created_at", { ascending: true }),
  ]);

  if (tsErr) throw bad(400, tsErr.message);

  const commentAttachments = Object.create(null) as Record<string, any[]>;
  for (const f of commentAttsWithUrls) {
    (commentAttachments[f.comment_id] ||= []).push(f);
  }
  const ticket_seen_by = (ts ?? []).filter((r) => r.actor_id !== ticket.created_by && r.actor_id !== uid).map((r) => ({ user_id: r.actor_id, seen_at: r.created_at }));

  return {
    ticket: {
      ...ticket,
      attachments: attachmentsWithUrls,
      comment_attachments: commentAttachments,
      ticket_seen_by,
      comments: (comments ?? []).map((x) => ({
        id: x.id,
        type: "comment",
        actor_id: x.author_id,
        created_at: x.created_at,
        updated_at: x.updated_at,
        data: { commentId: x.id, message: x.body },
      })),
      events: (events ?? []).map((x) => ({
        id: x.id,
        type: x.type,
        actor_id: x.actor_id,
        created_at: x.created_at,
        data: x.payload ?? {},
      })),
    },
  };
});
