import type { ComputedRef, InjectionKey } from "vue";

// Who sees whose tickets, as supervised_user_ids decides for list_tickets and the ticket policies
// (supabase/migrations/migrations.sql): a team's supervisors see everyone in it, members and fellow supervisors alike,
// and on down everyone in the teams its members supervise. A fellow supervisor's other teams stay theirs. Teams hold
// active people only, as only active members lead the rule down.

const supervises = (team: WorkspaceTeam, userId: string) => team.supervisors.some((user) => user.auth_user_id === userId);

// Everyone whose tickets a person sees through the teams they supervise, themselves included; empty if they supervise none
export const supervisedUserIds = (teams: WorkspaceTeam[], userId: string) => {
  const under = new Set(teams.filter((team) => supervises(team, userId)));
  // A set visits what joins it while it's walked, and keeps each team once, so teams that run each other end
  for (const team of under) for (const member of team.members) for (const other of teams) if (supervises(other, member.auth_user_id)) under.add(other);
  return new Set([...under].flatMap((team) => [...team.supervisors, ...team.members].map((user) => user.auth_user_id)));
};

// Everyone who sees a person's tickets: each supervisor whose teams reach them
export const supervisorIdsOf = (teams: WorkspaceTeam[], userId: string) => {
  const supervisorIds = new Set(teams.flatMap((team) => team.supervisors.map((user) => user.auth_user_id)));
  return new Set([...supervisorIds].filter((id) => id !== userId && supervisedUserIds(teams, id).has(userId)));
};

// The organization chart, read from teams alone. The default team is the top. A team hangs under a team one of its
// supervisors is a member of, from that member's card; under the smallest such team when there are several, while the
// others show that member's card pointing there. A team under none hangs under the default team.
export type TeamTree = {
  root: WorkspaceTeam | null;
  top: WorkspaceTeam[];
  // The teams drawn under a member's card in a team
  runs: (teamId: string, userId: string) => WorkspaceTeam[];
  // Where a member's teams are drawn when it's under another team they're in
  drawnUnder: (teamId: string, userId: string) => WorkspaceTeam | null;
  // The team and member card a team hangs from; null for the teams at the top
  hangsFrom: (teamId: string) => { team: WorkspaceTeam; user: WorkspaceUser } | null;
};

export const teamTree = (teams: WorkspaceTeam[]): TeamTree => {
  const size = (team: WorkspaceTeam) => team.supervisors.length + team.members.length;
  const byName = (a: WorkspaceTeam, b: WorkspaceTeam) => a.name.localeCompare(b.name, "tr");
  const biggestFirst = (a: WorkspaceTeam, b: WorkspaceTeam) => size(b) - size(a) || byName(a, b);
  const isMember = (team: WorkspaceTeam, userId: string) => team.members.some((user) => user.auth_user_id === userId);

  const root = teams.find((team) => team.is_default) ?? null;
  const rest = teams.filter((team) => team !== root);

  const candidates = new Map(
    rest.map((team) => [
      team.id,
      rest.filter((other) => other !== team && team.supervisors.some((user) => isMember(other, user.auth_user_id))).sort((a, b) => size(a) - size(b) || byName(a, b)),
    ]),
  );
  const parentOf = new Map(rest.map((team) => [team.id, candidates.get(team.id)![0] ?? null]));

  // Teams that hang under each other in a ring never reach the top; the one closing the ring goes there instead
  for (const team of rest) {
    const seen = new Set<string>();
    for (let current: WorkspaceTeam | null = team; current; current = parentOf.get(current.id) ?? null) {
      if (seen.has(current.id)) {
        parentOf.set(current.id, null);
        break;
      }
      seen.add(current.id);
    }
  }

  const key = (teamId: string, userId: string) => `${teamId}:${userId}`;
  const runs = new Map<string, WorkspaceTeam[]>();
  const drawnUnder = new Map<string, WorkspaceTeam>();
  const hangsFrom = new Map<string, { team: WorkspaceTeam; user: WorkspaceUser }>();
  for (const team of rest) {
    const parent = parentOf.get(team.id);
    if (!parent) continue;
    // In the parent, the team hangs from the first of its supervisors there
    const anchor = parent.members.find((user) => supervises(team, user.auth_user_id))!;
    const anchored = key(parent.id, anchor.auth_user_id);
    runs.set(anchored, [...(runs.get(anchored) ?? []), team]);
    hangsFrom.set(team.id, { team: parent, user: anchor });
    for (const other of candidates.get(team.id)!)
      if (other !== parent) for (const user of team.supervisors) if (isMember(other, user.auth_user_id)) drawnUnder.set(key(other.id, user.auth_user_id), parent);
  }

  return {
    root,
    top: rest.filter((team) => !parentOf.get(team.id)).sort(biggestFirst),
    runs: (teamId, userId) => [...(runs.get(key(teamId, userId)) ?? [])].sort(biggestFirst),
    drawnUnder: (teamId, userId) => drawnUnder.get(key(teamId, userId)) ?? null,
    hangsFrom: (teamId) => hangsFrom.get(teamId) ?? null,
  };
};

// How what's chosen touches a card: chosen (`strong`), lit with it (`ring`), or stepping back (`dim`)
export type ChartTone = "strong" | "ring" | "dim";

export const isLit = (tone?: ChartTone) => tone === "strong" || tone === "ring";

// What the chart's parts share: the tree, who or which team is chosen, what lights up for it (`tone`), which teams open
// by themselves for it (`forced`), which step back with their supervisors (`faded`), which teams a member runs light up
// (`lit`), and how far the row of those teams moves down to clear the shorter columns it passes under (`drop`, by the
// team and member it hangs from)
export type OrgChartContext = {
  tree: ComputedRef<TeamTree>;
  focusId: ComputedRef<string | undefined>;
  teamId: ComputedRef<string | undefined>;
  tone: (userIds: string[]) => ChartTone | undefined;
  forced: (team: WorkspaceTeam) => boolean;
  faded: (team: WorkspaceTeam) => boolean;
  lit: (team: WorkspaceTeam) => boolean;
  drop: (teamId: string, userId: string) => number;
  focus: (userId: string) => void;
  select: (teamId: string) => void;
};

export const ORG_CHART: InjectionKey<OrgChartContext> = Symbol("org-chart");
