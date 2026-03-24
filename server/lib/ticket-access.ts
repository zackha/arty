import { bad } from "~~/server/lib/app";
import type { TicketMailRecipients } from "~~/shared/types";

type TicketAccessRow = {
  created_by: string | null;
  assigned_to: string | null;
};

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
    filters.push(`assigned_to.in.(${supervisedUserIds.join(",")})`);
  }

  return filters.join(",");
}

export async function getUserAndSupervisorMailRecipients(supa: any, orgId: string, userId: string, excludeUserId?: string): Promise<TicketMailRecipients> {
  const { data: teamRows, error: teamErr } = await supa.from("team_assignments").select("team_id").eq("org_id", orgId).eq("user_id", userId);
  if (teamErr) throw bad(400, teamErr.message);

  const teamIds = [...new Set(((teamRows ?? []) as Array<{ team_id: string | null }>).map((row) => row.team_id).filter(Boolean))] as string[];

  let supervisorIds: string[] = [];

  if (teamIds.length) {
    const { data: supervisorRows, error: supervisorErr } = await supa
      .from("team_assignments")
      .select("user_id")
      .eq("org_id", orgId)
      .eq("relation", "supervisor")
      .in("team_id", teamIds);

    if (supervisorErr) throw bad(400, supervisorErr.message);

    supervisorIds = [...new Set(((supervisorRows ?? []) as Array<{ user_id: string | null }>).map((row) => row.user_id).filter(Boolean))] as string[];
  }

  const recipientIds = [...new Set([userId, ...supervisorIds])];
  if (!recipientIds.length) return { to: [], cc: [], bcc: [] };

  const { data: users, error: usersErr } = await supa.from("users").select("auth_user_id, email").eq("org_id", orgId).in("auth_user_id", recipientIds);
  if (usersErr) throw bad(400, usersErr.message);

  const recipients = ((users ?? []) as Array<{ auth_user_id: string; email: string | null }>).filter((user) => user.email && user.auth_user_id !== excludeUserId);
  if (!recipients.length) return { to: [], cc: [], bcc: [] };

  const primaryUser = recipients.find((user) => user.auth_user_id === userId);
  const others = recipients.filter((user) => user.auth_user_id !== userId);

  if (primaryUser?.email) {
    return {
      to: [primaryUser.email],
      cc: others.map((user) => user.email!).filter(Boolean),
      bcc: [],
    };
  }

  const [first, ...rest] = others;

  return {
    to: first?.email ? [first.email] : [],
    cc: rest.map((user) => user.email!).filter(Boolean),
    bcc: [],
  };
}

export async function getTicketMailRecipients(supa: any, orgId: string, assignedTo: string, excludeUserId?: string): Promise<TicketMailRecipients> {
  return getUserAndSupervisorMailRecipients(supa, orgId, assignedTo, excludeUserId);
}

export async function assertTicketAccess(supa: any, orgId: string, userId: string, ticket: TicketAccessRow) {
  const supervisedUserIds = await listUsersInSupervisedTeams(supa, orgId, userId);

  if (ticket.created_by === userId) return supervisedUserIds;
  if (ticket.assigned_to === userId) return supervisedUserIds;
  if (ticket.assigned_to && supervisedUserIds.includes(ticket.assigned_to)) return supervisedUserIds;

  throw bad(403, "Forbidden");
}

export async function addSignedTicketAttachmentUrls<T extends { path?: string | null }>(supa: any, attachments: T[] = []): Promise<Array<T & { url: string | null }>> {
  const paths = attachments.map((attachment) => attachment.path).filter((path): path is string => Boolean(path));

  if (!paths.length) {
    return attachments.map((attachment) => ({ ...attachment, url: null }));
  }

  const { data, error } = await supa.storage.from("ticket-attachments").createSignedUrls(paths, 60 * 60);
  if (error) throw bad(400, error.message);

  const urlByPath = new Map<string, string | null>(((data ?? []) as Array<{ path: string; signedUrl?: string | null }>).map((row) => [row.path, row.signedUrl ?? null] as const));

  return attachments.map((attachment) => ({
    ...attachment,
    url: attachment.path ? (urlByPath.get(attachment.path) ?? null) : null,
  }));
}
