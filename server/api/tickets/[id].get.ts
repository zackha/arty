import { admin, bad, meLite } from "~~/server/utils/app";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const a = admin(event);

  const id = event.context.params?.id as string;

  const { data: ticket, error: tErr } = await a
    .from("tickets")
    .select("id, title, description, attachment_path, priority, status, created_at, updated_at, created_by, assigned_to")
    .eq("org_id", me.org_id)
    .eq("id", id)
    .maybeSingle();

  if (tErr) throw bad(400, tErr.message);
  if (!ticket) throw bad(404, "Ticket not found");

  //const isMember = ticket.created_by === uid || ticket.assigned_to === uid;
  //if (!isMember) throw bad(403, "Forbidden");

  const { data: attachments, error: aErr } = await a
    .from("ticket_attachments")
    .select("id, path, file_name, content_type, size_bytes, created_at, uploader_id")
    .eq("org_id", me.org_id)
    .eq("ticket_id", id)
    .order("created_at", { ascending: true });

  if (aErr) throw bad(400, aErr.message);

  const { data: events, error: eErr } = await a
    .from("ticket_events")
    .select("id, type, actor_id, payload, created_at")
    .eq("ticket_id", id)
    .order("created_at", { ascending: true });

  if (eErr) throw bad(400, eErr.message);

  // --- collect all user ids we might need for UI (created_by, assigned_to, actor_id, payload.from/to/assignee)
  const ids = new Set<string>();
  ids.add(ticket.created_by);
  ids.add(ticket.assigned_to);

  for (const ev of events ?? []) {
    if (ev.actor_id) ids.add(ev.actor_id);

    const p: any = ev.payload || {};
    // common payload user fields
    if (typeof p.assignee === "string") ids.add(p.assignee);
    if (typeof p.from === "string" && p.from.length >= 30) ids.add(p.from);
    if (typeof p.to === "string" && p.to.length >= 30) ids.add(p.to);
    if (typeof p.actor_id === "string") ids.add(p.actor_id);
  }

  const idList = Array.from(ids).filter(Boolean);

  const { data: comments, error: cErr } = await a.from("ticket_comments").select("id, updated_at").eq("org_id", me.org_id).eq("ticket_id", id);

  if (cErr) throw bad(400, cErr.message);

  const commentsMeta = Object.fromEntries((comments ?? []).map((c) => [c.id, { updated_at: c.updated_at }]));

  const { data: users, error: uErr } = await a
    .from("users")
    .select("auth_user_id, first_name, last_name, email, role, avatar_path")
    .eq("org_id", me.org_id)
    .in("auth_user_id", idList);

  if (uErr) throw bad(400, uErr.message);

  const userMap = Object.fromEntries((users ?? []).map((u) => [u.auth_user_id, u]));

  const commentIds = (comments ?? []).map((c) => c.id);

  let commentAttachmentsMap: Record<string, any[]> = {};

  if (commentIds.length) {
    const { data: ca, error: caErr } = await a
      .from("comment_attachments")
      .select("id, comment_id, path, file_name, content_type, size_bytes, created_at, uploader_id")
      .eq("org_id", me.org_id)
      .in("comment_id", commentIds)
      .order("created_at", { ascending: true });

    if (caErr) throw bad(400, caErr.message);

    commentAttachmentsMap = (ca ?? []).reduce(
      (acc, x: any) => {
        const key = String(x.comment_id);
        (acc[key] ??= []).push(x);
        return acc;
      },
      {} as Record<string, any[]>,
    );
  }

  return {
    ticket: {
      ...ticket,
      created_by_user: userMap[ticket.created_by] ?? null,
      assigned_to_user: userMap[ticket.assigned_to] ?? null,
      user_map: userMap,
      comments_meta: commentsMeta,
      attachments: attachments ?? [],
      comment_attachments: commentAttachmentsMap,
      timeline: (events ?? [])
        .filter((x) => x.type !== "created" && x.type !== "updated")
        .map((x) => ({
          id: x.id,
          type: x.type,
          actor_id: x.actor_id,
          created_at: x.created_at,
          data: x.payload ?? {},
        })),
    },
  };
});
