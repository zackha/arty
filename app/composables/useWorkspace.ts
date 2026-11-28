const optionalPath = (p?: string | null) => p?.trim() || null;

export const useWorkspace = () => {
  const supabase = useSupabaseClient();

  // ── State ─────────────────────────────────────────────────────────────────
  const me = useState<WorkspaceMe | null>("workspace:me", () => null);
  const organization = useState<WorkspaceOrganization | null>("workspace:organization", () => null);
  const users = useState<WorkspaceUser[]>("workspace:users", () => []);
  const teams = useState<WorkspaceTeam[]>("workspace:teams", () => []);
  const presence = useState<Record<string, Presence>>("workspace:presence", () => ({}));
  // The time presence durations ("Boşta 12 dk") are read against; presence.client.ts moves it on.
  const presenceNow = useState<number>("workspace:presence-now", () => Date.now());
  const activeUsers = computed(() => users.value.filter((user) => !user.deactivated_at));
  // On Arty Pro: a running subscription, or its trial
  const subscribed = computed(() => ["active", "trialing"].includes(organization.value?.paddle_subscription_status ?? ""));

  // ── Computed ──────────────────────────────────────────────────────────────
  // Tüm kullanıcıların (me + workspace users) id → user map'i. Tek noktadan paylaşılır.
  const userMap = computed(() => {
    const map = new Map<string, WorkspaceUser>();
    for (const u of users.value) if (u.auth_user_id) map.set(u.auth_user_id, u);
    if (me.value?.auth_user_id) map.set(me.value.auth_user_id, me.value);
    return map;
  });

  // ── Helpers ───────────────────────────────────────────────────────────────
  const patchUser = (userId: string, patch: Partial<WorkspaceUser>) => {
    const i = users.value.findIndex((u) => u.auth_user_id === userId);
    if (i >= 0) users.value[i] = { ...users.value[i]!, ...patch };
  };

  const refreshOrganization = async () => {
    const data = await $fetch<{ organization: WorkspaceOrganization | null; users: WorkspaceUser[] }>("/api/org");
    organization.value = data.organization ?? null;
    users.value = data.users ?? [];
    if (me.value) me.value = { ...me.value, organization: organization.value };
  };

  const refreshTeams = async () => {
    teams.value = await $fetch<WorkspaceTeam[]>("/api/org/teams");
  };

  // ── Load ──────────────────────────────────────────────────────────────────
  const load = async () => {
    try {
      const [meData, orgData, teamData] = await Promise.all([
        $fetch<WorkspaceMe>("/api/me"),
        $fetch<{ organization: WorkspaceOrganization | null; users: WorkspaceUser[] }>("/api/org"),
        $fetch<WorkspaceTeam[]>("/api/org/teams"),
      ]);
      me.value = meData;
      organization.value = orgData.organization ?? meData.organization ?? null;
      users.value = orgData.users ?? [];
      teams.value = teamData ?? [];
    } catch (error: any) {
      if (error?.statusCode !== 404) throw error;
      // Removed from the organization: nothing here is theirs any more, even while the session is still valid.
      await supabase.auth.signOut({ scope: "local" });
    }
  };

  const reset = () => {
    me.value = null;
    organization.value = null;
    users.value = [];
    teams.value = [];
  };

  // ── Me ────────────────────────────────────────────────────────────────────
  const updateMe = async (body: UpdateMeInput) => {
    await $fetch("/api/me", { method: "PATCH", body });
    const myId = me.value?.auth_user_id;
    const patch = {
      first_name: body.firstName,
      last_name: body.lastName,
      avatar_path: optionalPath(body.avatarPath),
      description: body.description ?? null,
    };
    if (me.value) me.value = { ...me.value, ...patch };
    if (myId) patchUser(myId, patch);
  };

  const updateNotifications = async (body: UpdateNotificationsInput) => {
    await $fetch("/api/me/notifications", { method: "PATCH", body });
    const myId = me.value?.auth_user_id;
    const patch = {
      assigned_ticket_notifications: body.assignedTicketNotifications,
      supervised_team_notifications: body.supervisedTeamNotifications,
      mention_notifications: body.mentionNotifications,
      brief_email_notifications: body.briefEmailNotifications,
    };
    if (me.value) me.value = { ...me.value, ...patch };
    if (myId) patchUser(myId, patch);
  };

  // ── Organization ──────────────────────────────────────────────────────────
  const updateOrganization = async (body: UpdateOrganizationInput) => {
    await $fetch("/api/org", { method: "PATCH", body });
    const next: WorkspaceOrganization = { ...organization.value, name: body.name, logo_path: optionalPath(body.logoPath) };
    organization.value = next;
    if (me.value) me.value = { ...me.value, organization: next };
  };

  const createUser = async (body: CreateOrgUserInput) => {
    const res = await $fetch<CreateOrgUserResult>("/api/org/users", { method: "POST", body });
    await Promise.all([refreshOrganization(), refreshTeams()]);
    return res.userId;
  };

  const updateUser = async (userId: string, body: UpdateOrgUserInput) => {
    await $fetch(`/api/org/users/${userId}`, { method: "PATCH", body });
    const patch = {
      first_name: body.firstName,
      last_name: body.lastName,
      email: body.email,
      role: body.role,
      avatar_path: optionalPath(body.avatarPath),
      description: body.description ?? null,
    };
    patchUser(userId, patch);
    if (me.value?.auth_user_id === userId) me.value = { ...me.value, ...patch };
  };

  const deactivateUser = async (userId: string, reassignTo: string) => {
    await $fetch("/api/org/users/" + userId + "/deactivate", { method: "POST", body: { reassignTo } });
    await Promise.all([refreshOrganization(), refreshTeams()]);
  };

  const reactivateUser = async (userId: string) => {
    await $fetch("/api/org/users/" + userId + "/reactivate", { method: "POST" });
    await Promise.all([refreshOrganization(), refreshTeams()]);
  };

  // ── Teams ─────────────────────────────────────────────────────────────────
  const createTeam = async (body: CreateTeamInput) => {
    const result = await $fetch<{ id: string }>("/api/org/teams", { method: "POST", body });
    const memberUsers = activeUsers.value.filter((u) => body.memberIds.includes(u.auth_user_id));
    const supervisorUsers = activeUsers.value.filter((u) => body.supervisorIds.includes(u.auth_user_id));
    teams.value = [...teams.value, { id: result.id, name: body.name, is_default: false, created_at: new Date().toISOString(), members: memberUsers, supervisors: supervisorUsers }];
  };

  const updateTeam = async (teamId: string, body: UpdateTeamInput) => {
    await $fetch(`/api/org/teams/${teamId}`, { method: "PATCH", body });
    teams.value = teams.value.map((t) => (t.id !== teamId ? t : { ...t, name: body.name }));
  };

  const deleteTeam = async (teamId: string) => {
    await $fetch(`/api/org/teams/${teamId}`, { method: "DELETE" });
    teams.value = teams.value.filter((t) => t.id !== teamId);
  };

  // Someone takes a role in a team, which replaces the other role they had there (upsert_team_assignment)
  const assignTeamRole = async (teamId: string, body: TeamAssignmentInput, relation: TeamRole) => {
    const prev = [...teams.value];
    const user = activeUsers.value.find((u) => u.auth_user_id === body.userId);
    if (user) {
      const into = (list: WorkspaceUser[]) => (list.some((u) => u.auth_user_id === user.auth_user_id) ? list : [...list, user]);
      const outOf = (list: WorkspaceUser[]) => list.filter((u) => u.auth_user_id !== user.auth_user_id);
      teams.value = teams.value.map((t) =>
        t.id !== teamId
          ? t
          : relation === "member"
            ? { ...t, members: into(t.members), supervisors: outOf(t.supervisors) }
            : { ...t, supervisors: into(t.supervisors), members: outOf(t.members) },
      );
    }
    try {
      await $fetch(`/api/org/teams/${teamId}/assignments`, { method: "POST", body: { ...body, relation } });
      if (!user) await refreshTeams();
    } catch (error) {
      teams.value = prev;
      throw error;
    }
  };

  const addTeamMember = (teamId: string, body: TeamAssignmentInput) => assignTeamRole(teamId, body, "member");
  const addTeamSupervisor = (teamId: string, body: TeamAssignmentInput) => assignTeamRole(teamId, body, "supervisor");

  const removeTeamMember = async (teamId: string, userId: string) => {
    const prev = [...teams.value];
    teams.value = teams.value.map((t) => (t.id !== teamId ? t : { ...t, members: t.members.filter((m) => m.auth_user_id !== userId) }));
    try {
      await $fetch(`/api/org/teams/${teamId}/assignments/member/${userId}`, { method: "DELETE" });
    } catch (error) {
      teams.value = prev;
      throw error;
    }
  };

  const removeTeamSupervisor = async (teamId: string, userId: string) => {
    const prev = [...teams.value];
    teams.value = teams.value.map((t) => (t.id !== teamId ? t : { ...t, supervisors: t.supervisors.filter((s) => s.auth_user_id !== userId) }));
    try {
      await $fetch(`/api/org/teams/${teamId}/assignments/supervisor/${userId}`, { method: "DELETE" });
    } catch (error) {
      teams.value = prev;
      throw error;
    }
  };

  return {
    me,
    organization,
    users,
    activeUsers,
    subscribed,
    teams,
    presence,
    presenceNow,
    userMap,
    load,
    reset,
    refreshOrganization,
    updateMe,
    updateNotifications,
    updateOrganization,
    createUser,
    updateUser,
    deactivateUser,
    reactivateUser,
    createTeam,
    updateTeam,
    deleteTeam,
    addTeamMember,
    addTeamSupervisor,
    removeTeamMember,
    removeTeamSupervisor,
  };
};
