import { admin, bad, meLite, mustUid } from "~~/server/utils/app";

export default defineCachedEventHandler(
  async (event) => {
    const me = await meLite(event);
    const a = admin(event);

    const uid = await mustUid(event);
    const now = new Date().toISOString();

    const id = event.context.params?.id as string;

    const { data: ticket, error: tErr } = await a
      .from("tickets")
      .select("id, title, description, priority, status, created_at, updated_at, created_by, assigned_to")
      .eq("org_id", me.org_id)
      .eq("id", id)
      .maybeSingle();

    if (tErr) throw bad(400, tErr.message);
    if (!ticket) throw bad(404, "Ticket not found");

    //const isMember = ticket.created_by === uid || ticket.assigned_to === uid;
    //if (!isMember) throw bad(403, "Forbidden");

    const { data: events, error: eErr } = await a
      .from("ticket_events")
      .select("id, type, actor_id, payload, created_at")
      .eq("org_id", me.org_id)
      .eq("ticket_id", id)
      .order("created_at", { ascending: true });

    if (eErr) throw bad(400, eErr.message);

    // --- collect all user ids we might need for UI (created_by, assigned_to, actor_id, payload.from/to/assignee)
    const ids = new Set<string>();
    const isUuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

    if (ticket.created_by) ids.add(ticket.created_by);
    if (ticket.assigned_to) ids.add(ticket.assigned_to);

    for (const ev of events ?? []) {
      if (ev.actor_id && isUuid(ev.actor_id)) ids.add(ev.actor_id);

      const p: any = ev.payload || {};
      // common payload user fields
      if (typeof p.assignee === "string" && isUuid(p.assignee)) ids.add(p.assignee);
      if (typeof p.from === "string" && isUuid(p.from)) ids.add(p.from);
      if (typeof p.to === "string" && isUuid(p.to)) ids.add(p.to);
      if (typeof p.actor_id === "string" && isUuid(p.actor_id)) ids.add(p.actor_id);
    }

    const idList = Array.from(ids).filter(Boolean);

    const { data: users, error: uErr } = await a
      .from("users")
      .select("auth_user_id, first_name, last_name, email, role, avatar_path")
      .eq("org_id", me.org_id)
      .in("auth_user_id", idList);

    if (uErr) throw bad(400, uErr.message);

    const userMap = Object.fromEntries((users ?? []).map((u) => [u.auth_user_id, u]));

    const { data: attachments, error: attErr } = await a
      .from("ticket_attachments")
      .select("id, path, name, size, mime, created_at, uploader_id")
      .eq("org_id", me.org_id)
      .eq("ticket_id", id)
      .order("created_at", { ascending: true });

    if (attErr) throw bad(400, attErr.message);

    const { data: commentAtts, error: caErr } = await a
      .from("ticket_comment_attachments")
      .select("id, comment_id, path, name, size, mime, created_at, uploader_id")
      .eq("org_id", me.org_id)
      .eq("ticket_id", id)
      .order("created_at", { ascending: true });

    if (caErr) throw bad(400, caErr.message);

    const commentAttachments = Object.create(null) as Record<string, any[]>;
    for (const f of commentAtts ?? []) {
      (commentAttachments[f.comment_id] ||= []).push({
        id: f.id,
        path: f.path,
        name: f.name,
        size: f.size,
        mime: f.mime,
        created_at: f.created_at,
        uploader_id: f.uploader_id,
      });
    }

    if (uid !== ticket.created_by) {
      await a.from("ticket_seen").upsert({ ticket_id: id, user_id: uid, seen_at: now }, { onConflict: "ticket_id,user_id" });
    }

    const { data: ts, error: tsErr } = await a.from("ticket_seen").select("user_id, seen_at").eq("ticket_id", id).order("seen_at", { ascending: true });

    if (tsErr) throw bad(400, tsErr.message);

    const readerIds = Array.from(new Set((ts ?? []).map((x) => x.user_id)));

    const { data: readerUsers, error: ruErr } = await a
      .from("users")
      .select("auth_user_id, first_name, last_name, avatar_path")
      .eq("org_id", me.org_id)
      .in("auth_user_id", readerIds);

    if (ruErr) throw bad(400, ruErr.message);

    const readerMap = Object.fromEntries((readerUsers ?? []).map((u) => [u.auth_user_id, u]));

    const ticket_seen_by = (ts ?? []).filter((r) => r.user_id !== ticket.created_by && r.user_id !== uid).map((r) => ({ user: readerMap[r.user_id], seen_at: r.seen_at }));

    return {
      ticket: {
        ...ticket,
        created_by_user: userMap[ticket.created_by] ?? null,
        assigned_to_user: userMap[ticket.assigned_to] ?? null,
        user_map: userMap,
        attachments: attachments ?? [],
        comment_attachments: commentAttachments,
        ticket_seen_by,
        timeline: (events ?? []).map((x) => ({
          id: x.id,
          type: x.type,
          actor_id: x.actor_id,
          created_at: x.created_at,
          data: x.payload ?? {},
        })),
      },
    };
  },
  {
    name: "api/tickets",
    async getKey(event) {
      const id = await mustUid(event);
      const ticketId = event.context.params?.id as string;
      return ["ticket", id, ticketId].join("/");
    },
    swr: false,
    maxAge: 60,
  },
);
