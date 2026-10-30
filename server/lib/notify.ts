import { bad } from "~~/server/lib/app";
import { sendPush } from "~~/server/utils/push";

// Who hears about ticket activity is decided here once, as user ids; each channel then reaches them its own way.
// The to/cc shape is email's: the person the ticket concerns in "to", their team supervisors in "cc".
export type TicketRecipients = { to: string[]; cc: string[] };

// A push notification about a ticket: titled with the ticket, opening it when tapped. actorId is whoever did it, when a person did.
export type TicketPush = { ticketId: string; number: number; title: string; body: string; actorId?: string };

// How one piece of ticket activity is delivered: an email, and a push to every device of everyone told.
export type TicketChannels = { email: (mail: TicketMailRecipients) => Promise<unknown>; push: TicketPush };

const PREVIEW_LENGTH = 140;

// Push text for a ticket: "#7 Title" over the given line.
export const ticketPush = (ticket: { id: string; number: number; title: string }, body: string, actorId?: string): TicketPush => ({
  ticketId: ticket.id,
  number: ticket.number,
  title: `#${ticket.number} ${ticket.title}`,
  body,
  actorId,
});

// A one-line preview of markdown: mentions as @name, escapes ("\[") and formatting marks dropped, shortened.
export const textPreview = (markdown: string | null | undefined) => {
  const text = (markdown ?? "")
    .replace(MENTION_REGEX, "@$2")
    .replace(/\\([\\`*_{}[\]()#+\-.!>~|])/g, "$1")
    .replace(/[*_~`#>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > PREVIEW_LENGTH ? `${text.slice(0, PREVIEW_LENGTH - 1).trimEnd()}…` : text;
};

export const noRecipients = (): TicketRecipients => ({ to: [], cc: [] });

export function mergeTicketRecipients(...groups: TicketRecipients[]): TicketRecipients {
  return {
    to: [...new Set(groups.flatMap((group) => group.to))],
    cc: [...new Set(groups.flatMap((group) => group.cc))],
  };
}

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
  if (to.length) await send({ to, cc, bcc: [] });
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

// Their open desktop apps hear it on each person's private notify:<user id> channel (see add_notify_channel.sql).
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
export async function notifyMentions(supa: any, orgId: string, mentionIds: string[], excludeUserId: string, channels: TicketChannels) {
  const ids = mentionIds.filter((id) => id !== excludeUserId);
  if (!ids.length) return;

  const { data, error } = await supa.from("users").select("auth_user_id, mention_notifications").eq("org_id", orgId).is("deactivated_at", null).in("auth_user_id", ids);
  if (error) return;
  const mentioned = ((data ?? []) as Array<{ auth_user_id: string; mention_notifications: boolean }>).filter((user) => user.mention_notifications !== false);

  await Promise.all(mentioned.map((user) => notifyTicket(supa, orgId, { to: [user.auth_user_id], cc: [] }, channels)));
}
