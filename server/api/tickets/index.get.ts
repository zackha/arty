import { getQuery } from "h3";
import { admin, bad, meLite, mustUid } from "~~/server/utils/app";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const meId = await mustUid(event);
  const a = admin(event);

  const { scope } = getQuery(event) as { scope?: "incoming" | "mine" };

  let q = a
    .from("tickets")
    .select("id, title, priority, status, created_at, updated_at, created_by, assigned_to")
    .eq("org_id", me.org_id)
    .order("updated_at", { ascending: false });

  if (scope === "incoming") q = q.neq("created_by", meId);
  if (scope === "mine") q = q.eq("created_by", meId);

  const { data: tickets, error } = await q;

  if (error) throw bad(400, error.message);

  const list = tickets ?? [];
  const ids = Array.from(new Set(list.flatMap((t) => [t.created_by, t.assigned_to]).filter(Boolean)));
  const ticketIds = Array.from(new Set(list.map((t) => t.id)));

  if (!ids.length) return { tickets: [] };

  const { data: users, error: uErr } = await a
    .from("users")
    .select("auth_user_id, first_name, last_name, email, role, avatar_path")
    .eq("org_id", me.org_id)
    .in("auth_user_id", ids);

  if (uErr) throw bad(400, uErr.message);

  const byId = new Map((users ?? []).map((u) => [u.auth_user_id, u]));

  const commentCountById = new Map<string, number>();
  if (ticketIds.length) {
    const { data: commentEvents, error: cErr } = await a.from("ticket_events").select("ticket_id").eq("org_id", me.org_id).eq("type", "comment").in("ticket_id", ticketIds);

    if (cErr) throw bad(400, cErr.message);

    for (const ev of commentEvents ?? []) {
      if (!ev.ticket_id) continue;
      commentCountById.set(ev.ticket_id, (commentCountById.get(ev.ticket_id) ?? 0) + 1);
    }
  }

  const attachmentTicketIds = new Set<string>();
  if (ticketIds.length) {
    const { data: attRows, error: attErr } = await a.from("ticket_attachments").select("ticket_id").eq("org_id", me.org_id).in("ticket_id", ticketIds);

    if (attErr) throw bad(400, attErr.message);
    for (const r of attRows ?? []) if (r.ticket_id) attachmentTicketIds.add(r.ticket_id);

    const { data: cAttRows, error: cAttErr } = await a.from("ticket_comment_attachments").select("ticket_id").eq("org_id", me.org_id).in("ticket_id", ticketIds);

    if (cAttErr) throw bad(400, cAttErr.message);
    for (const r of cAttRows ?? []) if (r.ticket_id) attachmentTicketIds.add(r.ticket_id);
  }

  return {
    tickets: list.map((t) => ({
      ...t,
      created_by_user: byId.get(t.created_by) ?? null,
      assigned_to_user: byId.get(t.assigned_to) ?? null,
      has_attachments: attachmentTicketIds.has(t.id),
      comment_count: commentCountById.get(t.id) ?? 0,
    })),
  };
});
