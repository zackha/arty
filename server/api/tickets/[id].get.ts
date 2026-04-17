import { admin, bad, meLite, mustUid } from "~~/server/lib/app";
import { addSignedTicketAttachmentUrls } from "~~/server/lib/ticket-access";

export default defineEventHandler(async (event) => {
  const id = event.context.params?.id as string;
  const a = admin(event);

  const uid = await mustUid(event);
  const me = await meLite(event, uid);

  const [ticketResult, eventsResult, commentsResult, attachmentsResult, commentAttsResult] = await Promise.all([
    a
      .from("tickets")
      .select("id, number, title, description, priority, status, created_at, updated_at, created_by, assigned_to, comment_count, attachment_count, seen")
      .eq("org_id", me.org_id)
      .eq("id", id)
      .maybeSingle(),
    a
      .from("ticket_events")
      .select("id, type, actor_id, payload, created_at")
      .eq("org_id", me.org_id)
      .eq("ticket_id", id)
      .neq("type", "comment")
      .order("created_at", { ascending: true }),
    a.from("ticket_comments").select("id, author_id, body, created_at, updated_at").eq("org_id", me.org_id).eq("ticket_id", id).order("created_at", { ascending: true }),
    a.from("ticket_attachments").select("id, path, name, size, mime, created_at, uploader_id").eq("org_id", me.org_id).eq("ticket_id", id).order("created_at", { ascending: true }),
    a
      .from("ticket_comment_attachments")
      .select("id, comment_id, path, name, size, mime, created_at, uploader_id")
      .eq("org_id", me.org_id)
      .eq("ticket_id", id)
      .order("created_at", { ascending: true }),
  ]);

  if (ticketResult.error) throw bad(400, ticketResult.error.message);
  if (!ticketResult.data) throw bad(404, "Ticket not found");
  if (eventsResult.error) throw bad(400, eventsResult.error.message);
  if (commentsResult.error) throw bad(400, commentsResult.error.message);
  if (attachmentsResult.error) throw bad(400, attachmentsResult.error.message);
  if (commentAttsResult.error) throw bad(400, commentAttsResult.error.message);

  const seenEntries = ((ticketResult.data.seen ?? []) as { user_id: string; seen_at: string }[]).filter((e) => e.user_id !== uid);
  const seenUserIds = seenEntries.map((e) => e.user_id);

  const [attachmentsWithUrls, commentAttsWithUrls, seenUsersResult] = await Promise.all([
    addSignedTicketAttachmentUrls(a, attachmentsResult.data ?? []),
    addSignedTicketAttachmentUrls(a, commentAttsResult.data ?? []),
    seenUserIds.length
      ? a.from("users").select("auth_user_id, first_name, last_name, avatar_path").eq("org_id", me.org_id).in("auth_user_id", seenUserIds)
      : Promise.resolve({ data: [] }),
    a.rpc("mark_ticket_seen", { p_ticket_id: id, p_user_id: uid }),
  ]);

  const seenAtMap = new Map(seenEntries.map((e) => [e.user_id, e.seen_at]));

  const commentAttachments = Object.create(null) as Record<string, any[]>;
  for (const f of commentAttsWithUrls) {
    (commentAttachments[(f as any).comment_id] ||= []).push(f);
  }

  const { seen: _seen, ...ticketData } = ticketResult.data;

  return {
    ticket: {
      ...ticketData,
      is_unread: false,
      seen_by: (seenUsersResult.data ?? []).map((u) => ({ ...u, seen_at: seenAtMap.get(u.auth_user_id) ?? null })),
      attachments: attachmentsWithUrls,
      comment_attachments: commentAttachments,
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
