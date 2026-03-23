import { bad } from "~~/server/lib/app";

type TeamRow = {
  id: string;
  name: string;
  created_at: string;
};

type TeamMemberRow = {
  team_id: string;
  user_id: string;
  created_at: string;
};

type TeamUserRow = {
  auth_user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: "manager" | "staff";
  created_at: string;
  avatar_path: string | null;
  description: string | null;
};

export async function listTeamsWithMembers(supa: any, orgId: string) {
  const { data: teams, error: teamsErr } = await supa.from("teams").select("id, name, created_at").eq("org_id", orgId).order("created_at", { ascending: true });

  if (teamsErr) throw bad(400, teamsErr.message);

  const teamRows = (teams ?? []) as TeamRow[];

  const { data: memberships, error: membersErr } = await supa
    .from("team_members")
    .select("team_id, user_id, created_at")
    .eq("org_id", orgId)
    .order("created_at", { ascending: true });

  if (membersErr) throw bad(400, membersErr.message);

  const memberRows = (memberships ?? []) as TeamMemberRow[];
  const userIds = [...new Set(memberRows.map((membership) => membership.user_id))];

  let usersById = new Map<string, TeamUserRow>();

  if (userIds.length) {
    const { data: users, error: usersErr } = await supa
      .from("users")
      .select("auth_user_id, first_name, last_name, email, role, created_at, avatar_path, description")
      .eq("org_id", orgId)
      .in("auth_user_id", userIds)
      .order("first_name", { ascending: true });

    if (usersErr) throw bad(400, usersErr.message);

    usersById = new Map(((users ?? []) as TeamUserRow[]).map((user) => [user.auth_user_id, user]));
  }

  return teamRows.map((team) => ({
    ...team,
    members: memberRows
      .filter((membership) => membership.team_id === team.id)
      .map((membership) => usersById.get(membership.user_id))
      .filter(Boolean),
  }));
}

export async function listTeamMembers(supa: any, orgId: string, teamId: string) {
  const teams = await listTeamsWithMembers(supa, orgId);
  const team = teams.find((entry) => entry.id === teamId);
  if (!team) throw bad(404, "Team not found");
  return team.members;
}
