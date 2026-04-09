import { admin, bad, meLite, mustUid } from "~~/server/lib/app";
import { addSignedTicketAttachmentUrls, assertTicketAccess } from "~~/server/lib/ticket-access";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const a = admin(event);

  const uid = await mustUid(event);
  const now = new Date().toISOString();

  const id = event.context.params?.id as string;

  const { data: ticket, error: tErr } = await a
    .from("tickets_with_counts")
    .select("id, number, title, description, priority, status, created_at, updated_at, created_by, assigned_to, comment_count, attachment_count")
    .eq("org_id", me.org_id)
    .eq("id", id)
    .maybeSingle();

  if (tErr) throw bad(400, tErr.message);
  if (!ticket) throw bad(404, "Ticket not found");
  await assertTicketAccess(a, me.org_id, uid, ticket);

  const [{ data: events, error: eErr }, { data: comments, error: cErr }, { data: attachments, error: attErr }, { data: commentAtts, error: caErr }, { error: seenUpsertErr }] =
    await Promise.all([
      a
        .from("ticket_events")
        .select("id, type, actor_id, payload, created_at")
        .eq("org_id", me.org_id)
        .eq("ticket_id", id)
        .neq("type", "comment")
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
      uid !== ticket.created_by
        ? a.from("ticket_seen").upsert({ ticket_id: id, user_id: uid, seen_at: now }, { onConflict: "ticket_id,user_id" })
        : Promise.resolve({ error: null }),
    ]);

  if (eErr) throw bad(400, eErr.message);
  if (cErr) throw bad(400, cErr.message);
  if (attErr) throw bad(400, attErr.message);
  if (caErr) throw bad(400, caErr.message);
  if (seenUpsertErr) throw bad(400, seenUpsertErr.message);

  const [attachmentsWithUrls, commentAttsWithUrls, { data: ts, error: tsErr }] = await Promise.all([
    addSignedTicketAttachmentUrls(a, attachments ?? []),
    addSignedTicketAttachmentUrls(a, commentAtts ?? []),
    a.from("ticket_seen").select("user_id, seen_at").eq("ticket_id", id).order("seen_at", { ascending: true }),
  ]);

  if (tsErr) throw bad(400, tsErr.message);

  const commentAttachments = Object.create(null) as Record<string, any[]>;
  for (const f of commentAttsWithUrls) {
    (commentAttachments[f.comment_id] ||= []).push(f);
  }

  const ids = new Set<string>();
  const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
  const addId = (v: unknown) => typeof v === "string" && isUuid(v) && ids.add(v);

  addId(ticket.created_by);
  addId(ticket.assigned_to);

  for (const comment of comments ?? []) {
    addId(comment.author_id);
  }

  for (const ev of events ?? []) {
    addId(ev.actor_id);
    const p: any = ev.payload || {};
    addId(p.from);
    addId(p.to);
    addId(p.actor_id);
  }

  for (const seen of ts ?? []) addId(seen.user_id);

  const idList = [...ids];
  const { data: users, error: uErr } = idList.length
    ? await a.from("users").select("auth_user_id, first_name, last_name, email, role, avatar_path").eq("org_id", me.org_id).in("auth_user_id", idList)
    : { data: [], error: null };

  if (uErr) throw bad(400, uErr.message);

  const userMap = Object.fromEntries((users ?? []).map((u) => [u.auth_user_id, u]));

  const ticket_seen_by = (ts ?? []).filter((r) => r.user_id !== ticket.created_by && r.user_id !== uid).map((r) => ({ user: userMap[r.user_id], seen_at: r.seen_at }));

  return {
    ticket: {
      ...ticket,
      created_by_user: ticket.created_by ? (userMap[ticket.created_by] ?? null) : null,
      assigned_to_user: ticket.assigned_to ? (userMap[ticket.assigned_to] ?? null) : null,
      user_map: userMap,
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
