const optionalPath = (p?: string | null) => p?.trim() || null;

export const useWorkspace = () => {
  // ── State ─────────────────────────────────────────────────────────────────
  const me = useState<WorkspaceMe | null>("workspace:me", () => null);
  const organization = useState<WorkspaceOrganization | null>("workspace:organization", () => null);
  const users = useState<WorkspaceUser[]>("workspace:users", () => []);
  const teams = useState<WorkspaceTeam[]>("workspace:teams", () => []);
  const loaded = useState("workspace:loaded", () => false);
  const inflight = useState<Promise<void> | null>("workspace:inflight", () => null);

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
    if (loaded.value) return;
    if (inflight.value) return inflight.value;

    inflight.value = Promise.all([
      $fetch<WorkspaceMe>("/api/me"),
      $fetch<{ organization: WorkspaceOrganization | null; users: WorkspaceUser[] }>("/api/org"),
      $fetch<WorkspaceTeam[]>("/api/org/teams"),
    ])
      .then(([meData, orgData, teamData]) => {
        me.value = meData;
        organization.value = orgData.organization ?? meData.organization ?? null;
        users.value = orgData.users ?? [];
        teams.value = teamData ?? [];
        loaded.value = true;
      })
      .catch((error: any) => {
        if (Number(error?.statusCode ?? error?.status ?? 0) !== 401) throw error;
      })
      .finally(() => {
        inflight.value = null;
      });

    return inflight.value;
  };

  const reset = () => {
    me.value = null;
    organization.value = null;
    users.value = [];
    teams.value = [];
    loaded.value = false;
    inflight.value = null;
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

  // ── Organization ──────────────────────────────────────────────────────────
  const updateOrganization = async (body: UpdateOrganizationInput) => {
    await $fetch("/api/org", { method: "PATCH", body });
    const next: WorkspaceOrganization = { ...organization.value, name: body.name, logo_path: optionalPath(body.logoPath) };
    organization.value = next;
    if (me.value) me.value = { ...me.value, organization: next };
  };

  const deleteOrganization = async () => {
    await $fetch("/api/org", { method: "DELETE" });
    reset();
  };

  const createUser = async (body: CreateOrgUserInput) => {
    const res = await $fetch<CreateOrgUserResult>("/api/org/users", { method: "POST", body });
    await refreshOrganization();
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

  // ── Teams ─────────────────────────────────────────────────────────────────
  const createTeam = async (body: CreateTeamInput) => {
    await $fetch("/api/org/teams", { method: "POST", body });
    await refreshTeams();
  };

  const updateTeam = async (teamId: string, body: UpdateTeamInput) => {
    await $fetch(`/api/org/teams/${teamId}`, { method: "PATCH", body });
    await refreshTeams();
  };

  const deleteTeam = async (teamId: string) => {
    await $fetch(`/api/org/teams/${teamId}`, { method: "DELETE" });
    await refreshTeams();
  };

  const addTeamMember = async (teamId: string, body: AddTeamMemberInput) => {
    const prev = [...teams.value];
    const user = users.value.find((u) => u.auth_user_id === body.userId);
    if (user) {
      teams.value = teams.value.map((t) => (t.id !== teamId || t.members.some((m) => m.auth_user_id === body.userId) ? t : { ...t, members: [...t.members, user] }));
    }
    try {
      await $fetch(`/api/org/teams/${teamId}/assignments`, { method: "POST", body: { ...body, relation: "member" } });
      if (!user) await refreshTeams();
    } catch (error) {
      teams.value = prev;
      throw error;
    }
  };

  const addTeamSupervisor = async (teamId: string, body: AddTeamSupervisorInput) => {
    const prev = [...teams.value];
    const user = users.value.find((u) => u.auth_user_id === body.userId);
    if (user) {
      teams.value = teams.value.map((t) => (t.id !== teamId || t.supervisors.some((s) => s.auth_user_id === body.userId) ? t : { ...t, supervisors: [...t.supervisors, user] }));
    }
    try {
      await $fetch(`/api/org/teams/${teamId}/assignments`, { method: "POST", body: { ...body, relation: "supervisor" } });
      if (!user) await refreshTeams();
    } catch (error) {
      teams.value = prev;
      throw error;
    }
  };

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
    teams,
    reset,
    load,
    updateMe,
    updateOrganization,
    deleteOrganization,
    createUser,
    updateUser,
    createTeam,
    updateTeam,
    deleteTeam,
    addTeamMember,
    addTeamSupervisor,
    removeTeamMember,
    removeTeamSupervisor,
  };
};
