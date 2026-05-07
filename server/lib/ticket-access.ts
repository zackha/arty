import type { H3Event } from "h3";
import { serverSupabaseClient } from "#supabase/server";
import { bad } from "~~/server/lib/app";
import { addSignedStorageUrls } from "~~/server/lib/storage";
import { sendTicketMentionEmail } from "~~/server/utils/mailer";

export const EMPTY_TICKET_MAIL_RECIPIENTS: TicketMailRecipients = {
  to: [],
  cc: [],
  bcc: [],
};

export function mergeTicketMailRecipients(...groups: TicketMailRecipients[]): TicketMailRecipients {
  return {
    to: [...new Set(groups.flatMap((group) => group.to))],
    cc: [...new Set(groups.flatMap((group) => group.cc))],
    bcc: [...new Set(groups.flatMap((group) => group.bcc))],
  };
}

export function hasTicketMailRecipients(group: TicketMailRecipients) {
  return group.to.length || group.cc.length || group.bcc.length;
}

export async function listUsersInSupervisedTeams(supa: any, orgId: string, supervisorId: string): Promise<string[]> {
  const { data: supervisorTeams, error: supervisorErr } = await supa
    .from("team_assignments")
    .select("team_id")
    .eq("org_id", orgId)
    .eq("user_id", supervisorId)
    .eq("relation", "supervisor");

  if (supervisorErr) throw bad(400, supervisorErr.message);

  const teamIds = [...new Set(((supervisorTeams ?? []) as Array<{ team_id: string | null }>).map((row) => row.team_id).filter(Boolean))] as string[];
  if (!teamIds.length) return [];

  const { data: users, error: usersErr } = await supa.from("team_assignments").select("user_id").eq("org_id", orgId).in("team_id", teamIds);

  if (usersErr) throw bad(400, usersErr.message);

  return [...new Set(((users ?? []) as Array<{ user_id: string | null }>).map((row) => row.user_id).filter(Boolean))] as string[];
}

export function buildTicketVisibilityOrFilter(userId: string, supervisedUserIds: string[]) {
  const filters = [`created_by.eq.${userId}`, `assigned_to.eq.${userId}`];

  if (supervisedUserIds.length) {
    filters.push(`created_by.in.(${supervisedUserIds.join(",")})`);
    filters.push(`assigned_to.in.(${supervisedUserIds.join(",")})`);
  }

  return filters.join(",");
}

export async function getUserAndSupervisorMailRecipients(supa: any, orgId: string, userId: string, excludeUserId?: string): Promise<TicketMailRecipients> {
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

  const supervisorIds = [...new Set(supervisorTeams.map((r) => r.user_id).filter(Boolean))] as string[];
  const recipientIds = [...new Set([userId, ...supervisorIds])];
  if (!recipientIds.length) return { to: [], cc: [], bcc: [] };

  const { data: users, error: usersErr } = await supa
    .from("users")
    .select("auth_user_id, email, assigned_ticket_notifications, supervised_team_notifications")
    .eq("org_id", orgId)
    .in("auth_user_id", recipientIds);
  if (usersErr) throw bad(400, usersErr.message);

  type UserRow = { auth_user_id: string; email: string | null; assigned_ticket_notifications: boolean; supervised_team_notifications: Record<string, boolean> | null };
  const userMap = new Map(((users ?? []) as UserRow[]).map((u) => [u.auth_user_id, u]));

  // Primary user: filtered by assigned_ticket_notifications
  const primaryUser = userMap.get(userId);
  const primaryIncluded = primaryUser?.email && primaryUser.auth_user_id !== excludeUserId && primaryUser.assigned_ticket_notifications !== false;

  // Supervisors: included if at least one connecting team has notifications enabled
  const supervisorEmails: string[] = [];
  for (const supervisorId of supervisorIds) {
    if (supervisorId === excludeUserId) continue;
    const supervisor = userMap.get(supervisorId);
    if (!supervisor?.email) continue;

    const connectingTeamIds = supervisorTeams.filter((r) => r.user_id === supervisorId).map((r) => r.team_id);
    const prefs = supervisor.supervised_team_notifications ?? {};
    const hasEnabledTeam = connectingTeamIds.some((teamId) => prefs[teamId] !== false);
    if (hasEnabledTeam) supervisorEmails.push(supervisor.email);
  }

  if (primaryIncluded && primaryUser?.email) {
    return { to: [primaryUser.email], cc: supervisorEmails, bcc: [] };
  }

  const [first, ...rest] = supervisorEmails;
  return { to: first ? [first] : [], cc: rest, bcc: [] };
}

export async function getTicketMailRecipients(supa: any, orgId: string, assignedTo: string, excludeUserId?: string): Promise<TicketMailRecipients> {
  return getUserAndSupervisorMailRecipients(supa, orgId, assignedTo, excludeUserId);
}

export async function assertTicketAccess(event: H3Event, ticketId: string) {
  const supa = await serverSupabaseClient(event);
  const { data, error } = await supa.rpc("can_access_ticket", { p_ticket_id: ticketId });

  if (error) throw bad(400, error.message);
  if (!data) throw bad(403, "Forbidden");
}

export function assertTicketAttachmentPaths(orgId: string, ticketId: string, attachments: AttachmentUpload[] = [], commentId?: string) {
  if (
    attachments.some((attachment) => {
      const parts = attachment.path?.split("/") ?? [];
      return commentId
        ? parts.length !== 5 || parts[0] !== orgId || parts[1] !== ticketId || parts[2] !== "comments" || parts[3] !== commentId || !parts[4]
        : parts.length !== 3 || parts[0] !== orgId || parts[1] !== ticketId || !parts[2];
    })
  ) {
    throw bad(400, "Invalid ticket attachment path");
  }
}

export async function addSignedTicketAttachmentUrls<T extends { path?: string | null }>(supa: any, attachments: T[] = []): Promise<Array<T & { url: string | null }>> {
  return addSignedStorageUrls(supa.storage, "ticket-attachments", attachments);
}

export function parseMentionIds(text: string | null | undefined): string[] {
  if (!text) return [];
  const matches = [...text.matchAll(/\[@ id="([^"]+)" label="[^"]*"\]/g)];
  return [...new Set(matches.map((m) => m[1]!))];
}

export async function syncDescriptionMentions(supaService: any, orgId: string, ticketId: string, description: string | null | undefined): Promise<string[]> {
  const mentionIds = parseMentionIds(description);

  const { error: delErr } = await supaService.from("ticket_mentions").delete().eq("ticket_id", ticketId).is("comment_id", null);
  if (delErr) throw bad(400, delErr.message);

  if (!mentionIds.length) return [];

  const { error: insErr } = await supaService.from("ticket_mentions").insert(mentionIds.map((userId) => ({ org_id: orgId, ticket_id: ticketId, user_id: userId })));
  if (insErr) throw bad(400, insErr.message);

  return mentionIds;
}

export async function insertCommentMentions(supaService: any, orgId: string, ticketId: string, commentId: string, body: string): Promise<string[]> {
  const mentionIds = parseMentionIds(body);
  if (!mentionIds.length) return [];

  const { error } = await supaService.from("ticket_mentions").insert(mentionIds.map((userId) => ({ org_id: orgId, ticket_id: ticketId, user_id: userId, comment_id: commentId })));
  if (error) throw bad(400, error.message);

  return mentionIds;
}

async function getMentionMailRecipient(supa: any, orgId: string, userId: string): Promise<TicketMailRecipients> {
  const { data: user, error } = await supa.from("users").select("email, mention_notifications").eq("org_id", orgId).eq("auth_user_id", userId).maybeSingle();

  if (error || !user?.email || user.mention_notifications === false) return { to: [], cc: [], bcc: [] };
  return { to: [user.email], cc: [], bcc: [] };
}

export async function sendMentionEmails(
  event: H3Event,
  a: any,
  orgId: string,
  mentionIds: string[],
  excludeUserId: string,
  ticketPayload: Omit<TicketCommentMailPayload, "to" | "cc" | "bcc">,
): Promise<void> {
  const filtered = mentionIds.filter((id) => id !== excludeUserId);
  if (!filtered.length) return;

  await Promise.all(
    filtered.map(async (mentionedUserId) => {
      const r = await getMentionMailRecipient(a, orgId, mentionedUserId);
      if (!hasTicketMailRecipients(r)) return;
      await sendTicketMentionEmail(event, { ...ticketPayload, ...r });
    }),
  );
}
