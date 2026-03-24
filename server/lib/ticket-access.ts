import { bad } from "~~/server/lib/app";

type TicketAccessRow = {
  created_by: string | null;
  assigned_to: string | null;
};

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

  const { data: users, error: usersErr } = await supa
    .from("team_assignments")
    .select("user_id")
    .eq("org_id", orgId)
    .in("team_id", teamIds);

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

  const urlByPath = new Map<string, string | null>(
    ((data ?? []) as Array<{ path: string; signedUrl?: string | null }>).map((row) => [row.path, row.signedUrl ?? null] as const),
  );

  return attachments.map((attachment) => ({
    ...attachment,
    url: attachment.path ? (urlByPath.get(attachment.path) ?? null) : null,
  }));
}