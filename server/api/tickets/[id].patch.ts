import { admin, bad, body, mustUid, meLite } from "~~/server/lib/app";
import { sendTicketPriorityUpdatedEmail, sendTicketStatusUpdatedEmail } from "~~/server/utils/mailer";
import { UpdateTicketSchema } from "~~/server/utils/schemas";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const uid = await mustUid(event);
  const b = await body(event, UpdateTicketSchema);
  const a = admin(event);

  const id = event.context.params?.id as string;

  const { data: old, error: tErr } = await a
    .from("tickets")
    .select("id, number, title, description, priority, status, created_by, assigned_to")
    .eq("org_id", me.org_id)
    .eq("id", id)
    .maybeSingle();

  if (tErr) throw bad(400, tErr.message);
  if (!old) throw bad(404, "Ticket not found");

  // const isMember = old.created_by === uid || old.assigned_to === uid;
  // if (!isMember) throw bad(403, "Forbidden");

  // assignedTo değişiyorsa: aynı org’da mı?
  if (b.assignedTo) {
    const { data: assignee, error: assErr } = await a.from("users").select("auth_user_id").eq("org_id", me.org_id).eq("auth_user_id", b.assignedTo).maybeSingle();

    if (assErr) throw bad(400, assErr.message);
    if (!assignee) throw bad(400, "Assigned user not in your organization");
  }

  const patch: any = { updated_at: new Date().toISOString() };

  if (b.title !== undefined) patch.title = b.title;
  if (b.description !== undefined) patch.description = b.description ?? null;
  if (b.priority !== undefined) patch.priority = b.priority;
  if (b.status !== undefined) patch.status = b.status;
  if (b.assignedTo !== undefined) patch.assigned_to = b.assignedTo;

  const { error: upErr } = await a.from("tickets").update(patch).eq("org_id", me.org_id).eq("id", id);
  if (upErr) throw bad(400, upErr.message);

  // events (sadece değişenlere yaz)
  const events: any[] = [];

  if (b.priority !== undefined && b.priority !== old.priority) {
    events.push({ type: "priority_changed", payload: { from: old.priority, to: b.priority } });
  }

  if (b.status !== undefined && b.status !== old.status) {
    events.push({ type: "status_changed", payload: { from: old.status, to: b.status } });
  }

  if (b.assignedTo !== undefined && b.assignedTo !== old.assigned_to) {
    events.push({
      type: "assignee_changed",
      payload: { from: old.assigned_to, to: b.assignedTo },
    });
  }

  const updatedFields: any = {};
  if (b.title !== undefined && b.title !== old.title) updatedFields.title = { from: old.title, to: b.title };
  if (b.description !== undefined && (b.description ?? null) !== (old.description ?? null))
    updatedFields.description = { from: old.description ?? null, to: b.description ?? null };

  if (Object.keys(updatedFields).length) {
    events.push({ type: "updated", payload: updatedFields });
  }

  if (events.length) {
    await a.from("ticket_events").insert(
      events.map((e) => ({
        org_id: me.org_id,
        ticket_id: id,
        actor_id: uid,
        type: e.type,
        payload: e.payload,
      })),
    );
  }

  const priorityChanged = b.priority !== undefined && b.priority !== old.priority;
  const statusChanged = b.status !== undefined && b.status !== old.status;

  if (priorityChanged || statusChanged) {
    const assigneeId = b.assignedTo ?? old.assigned_to;

    if (assigneeId) {
      try {
        const { data: assignee } = await a.from("users").select("email").eq("org_id", me.org_id).eq("auth_user_id", assigneeId).maybeSingle();

        if (assignee?.email) {
          const ticketPayload = {
            to: [assignee.email],
            cc: [],
            bcc: [],
            firstName: me.first_name,
            lastName: me.last_name,
            avatarPath: me.avatar_path,
            ticket: {
              id: old.id,
              number: old.number,
              title: b.title ?? old.title,
              priority: b.priority ?? old.priority,
              status: b.status ?? old.status,
              description: b.description !== undefined ? (b.description ?? null) : old.description,
            },
          };

          if (statusChanged) {
            await sendTicketStatusUpdatedEmail(event, {
              ...ticketPayload,
              statusFrom: old.status,
              statusTo: b.status!,
            });
          }

          if (priorityChanged) {
            await sendTicketPriorityUpdatedEmail(event, {
              ...ticketPayload,
              priorityFrom: old.priority,
              priorityTo: b.priority!,
            });
          }
        }
      } catch (e) {
        console.error("sendTicketStatus/PriorityUpdatedEmail failed:", e);
      }
    }
  }

  return { ok: true };
});
