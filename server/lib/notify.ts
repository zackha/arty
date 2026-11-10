import { bad } from "~~/server/lib/app";
import { sendPush } from "~~/server/utils/push";

// Who hears about ticket activity is decided here once, as user ids; each channel then reaches them its own way.
// The to/cc shape is email's: the person the ticket concerns in "to", their team supervisors and the ticket's followers in "cc".
export type TicketRecipients = { to: string[]; cc: string[] };

// A push notification about a ticket: titled with the ticket, opening it when tapped. actorId is whoever did it, when a person did.
export type TicketPush = { ticketId: string; number: number; title: string; body: string; actorId?: string };

// How one piece of ticket activity is delivered: an email, and a push to every device of everyone told.
export type TicketChannels = { email: (mail: TicketMailRecipients) => Promise<unknown>; push: TicketPush };

// Push text for a ticket: "#7 Title" over the given line.
export const ticketPush = (ticket: { id: string; number: number; title: string }, body: string, actorId?: string): TicketPush => ({
  ticketId: ticket.id,
  number: ticket.number,
  title: `#${ticket.number} ${ticket.title}`,
  body,
  actorId,
});

export function mergeTicketRecipients(...groups: TicketRecipients[]): TicketRecipients {
  return {
    to: [...new Set(groups.flatMap((group) => group.to))],
    cc: [...new Set(groups.flatMap((group) => group.cc))],
  };
}

export const withoutUsers = (recipients: TicketRecipients, userIds: string[]): TicketRecipients => ({
  to: recipients.to.filter((id) => !userIds.includes(id)),
  cc: recipients.cc.filter((id) => !userIds.includes(id)),
});

// The user, unless they turned off notifications for tickets assigned to them, and the supervisors of their teams,
// each per their team setting. Without the user, the first supervisor moves up to "to". The actor is never included.
export async function getUserAndSupervisorRecipients(supa: any, orgId: string, userId: string, excludeUserId?: string): Promise<TicketRecipients> {
  const { data: teamRows, error: teamErr } = await supa.from("team_assignments").select("team_id").eq("org_id", orgId).eq("user_id", userId);
  if (teamErr) throw bad(400, teamErr.message);

  const teamIds = [...new Set(((teamRows ?? []) as Array<{ team_id: string | null }>).map((row) => row.team_id).filter(Boolean))] as string[];

  let supervisorTeams: Array<{ user_id: string; team_id: string }> = [];
  if (teamIds.length) {
    const { data: supervisorRows, error: supervisorErr } = await supa
      .from("team_assignments")
      .select("user_id, team_id")
      .eq("org_id", orgId)
      .eq("relation", "supervisor")
      .in("team_id", teamIds);
    if (supervisorErr) throw bad(400, supervisorErr.message);
    supervisorTeams = (supervisorRows ?? []) as Array<{ user_id: string; team_id: string }>;
  }

  const supervisorIds = [...new Set(supervisorTeams.map((row) => row.user_id).filter(Boolean))] as string[];

  const { data: users, error: usersErr } = await supa
    .from("users")
    .select("auth_user_id, assigned_ticket_notifications, supervised_team_notifications")
    .eq("org_id", orgId)
    .is("deactivated_at", null)
    .in("auth_user_id", [...new Set([userId, ...supervisorIds])]);
  if (usersErr) throw bad(400, usersErr.message);

  type UserRow = { auth_user_id: string; assigned_ticket_notifications: boolean; supervised_team_notifications: Record<string, boolean> | null };
  const userMap = new Map(((users ?? []) as UserRow[]).map((user) => [user.auth_user_id, user]));

  const primary = userMap.get(userId);
  const primaryIncluded = primary && userId !== excludeUserId && primary.assigned_ticket_notifications !== false;

  const supervisors = supervisorIds.filter((supervisorId) => {
    const supervisor = userMap.get(supervisorId);
    if (supervisorId === excludeUserId || !supervisor) return false;
    const prefs = supervisor.supervised_team_notifications ?? {};
    return supervisorTeams.some((row) => row.user_id === supervisorId && prefs[row.team_id] !== false);
  });

  if (primaryIncluded) return { to: [userId], cc: supervisors };
  const [first, ...rest] = supervisors;
  return { to: first ? [first] : [], cc: rest };
}

// Everyone who hears about activity on a ticket: its creator and assignee with their supervisors, and, like GitHub,
// everyone mentioned on it, in "cc" per their mention setting. Creator and assignee follow their own setting instead.
export async function getTicketRecipients(
  supa: any,
  orgId: string,
  ticket: { id: string; created_by: string; assigned_to: string },
  excludeUserId: string,
): Promise<TicketRecipients> {
  const [creatorRecipients, assigneeRecipients, mentionedIds] = await Promise.all([
    getUserAndSupervisorRecipients(supa, orgId, ticket.created_by, excludeUserId),
    getUserAndSupervisorRecipients(supa, orgId, ticket.assigned_to, excludeUserId),
    getMentionedUserIds(supa, orgId, ticket.id),
  ]);

  const skip = [excludeUserId, ticket.created_by, ticket.assigned_to];
  const followers = await withMentionNotifications(
    supa,
    orgId,
    mentionedIds.filter((id) => !skip.includes(id)),
  );
  return mergeTicketRecipients(creatorRecipients, assigneeRecipients, { to: [], cc: followers });
}

async function getMentionedUserIds(supa: any, orgId: string, ticketId: string): Promise<string[]> {
  const { data, error } = await supa.from("ticket_mentions").select("user_id").eq("org_id", orgId).eq("ticket_id", ticketId);
  if (error) throw bad(400, error.message);
  return [...new Set(((data ?? []) as Array<{ user_id: string }>).map((row) => row.user_id))];
}

// Of these people, the active ones who keep mention notifications on.
async function withMentionNotifications(supa: any, orgId: string, userIds: string[]): Promise<string[]> {
  if (!userIds.length) return [];

  const { data, error } = await supa.from("users").select("auth_user_id, mention_notifications").eq("org_id", orgId).is("deactivated_at", null).in("auth_user_id", userIds);
  if (error) throw bad(400, error.message);
  return ((data ?? []) as Array<{ auth_user_id: string; mention_notifications: boolean }>).filter((user) => user.mention_notifications !== false).map((user) => user.auth_user_id);
}

async function emailsByUser(supa: any, orgId: string, userIds: string[]) {
  const { data, error } = await supa.from("users").select("auth_user_id, email").eq("org_id", orgId).in("auth_user_id", userIds);
  if (error) throw bad(400, error.message);
  return new Map(((data ?? []) as Array<{ auth_user_id: string; email: string | null }>).map((user) => [user.auth_user_id, user.email]));
}

async function emailTo(supa: any, orgId: string, recipients: TicketRecipients, send: TicketChannels["email"]) {
  const emails = await emailsByUser(supa, orgId, [...recipients.to, ...recipients.cc]);
  const toEmails = (ids: string[]) => [...new Set(ids.map((id) => emails.get(id)).filter((email): email is string => Boolean(email)))];
  let to = toEmails(recipients.to);
  let cc = toEmails(recipients.cc);
  if (!to.length) [to, cc] = [cc.slice(0, 1), cc.slice(1)];
  if (to.length) await send({ to, cc });
}

// Every phone of these people gets the push (desktop apps have no push token); tokens Expo no longer knows are cleared.
async function pushTo(supa: any, userIds: string[], push: TicketPush) {
  const { data, error } = await supa.from("user_devices").select("push_token").in("user_id", userIds).not("push_token", "is", null);
  if (error) throw bad(400, error.message);
  const tokens = ((data ?? []) as Array<{ push_token: string }>).map((device) => device.push_token);
  if (!tokens.length) return;

  const unregistered = await sendPush(
    tokens.map((to) => ({ to, title: push.title, body: push.body, data: { ticketId: push.ticketId }, sound: "default", threadId: push.ticketId })),
  );
  if (unregistered.length) await supa.from("user_devices").update({ push_token: null }).in("push_token", unregistered);
}

// Their open desktop apps hear it on each person's private notify:<user id> channel (see notify_channel_receive).
async function broadcastTo(supa: any, userIds: string[], push: TicketPush) {
  await Promise.all(
    userIds.map(async (userId) => {
      const channel = supa.channel(`notify:${userId}`, { config: { private: true } });
      try {
        await channel.httpSend("ticket", push);
      } finally {
        await supa.removeChannel(channel);
      }
    }),
  );
}

// Email, push and desktop go out together; a push or desktop failure is logged and never holds back the email.
export async function notifyTicket(supa: any, orgId: string, recipients: TicketRecipients, channels: TicketChannels) {
  const userIds = [...new Set([...recipients.to, ...recipients.cc])];
  if (!userIds.length) return;

  await Promise.all([
    emailTo(supa, orgId, recipients, channels.email),
    pushTo(supa, userIds, channels.push).catch((error) => console.error("ticket push failed:", error)),
    broadcastTo(supa, userIds, channels.push).catch((error) => console.error("ticket desktop notify failed:", error)),
  ]);
}

// Everyone mentioned, except the author and those who turned mention notifications off, each told on their own.
// Returns who was told, so the same activity doesn't reach them a second time as a plain update (withoutUsers).
export async function notifyMentions(supa: any, orgId: string, mentionIds: string[], excludeUserId: string, channels: TicketChannels): Promise<string[]> {
  const mentioned = await withMentionNotifications(
    supa,
    orgId,
    mentionIds.filter((id) => id !== excludeUserId),
  ).catch(() => [] as string[]);

  await Promise.all(mentioned.map((userId) => notifyTicket(supa, orgId, { to: [userId], cc: [] }, channels)));
  return mentioned;
}
