import { DESKTOP_AUTH_REDIRECT, getAuthRedirectBase, isDesktopAuthRedirect } from "~~/shared/auth-redirect";

export const useWorkspace = () => {
  const apiFetch = useRequestFetch();
  const teamApiFetch = apiFetch as <T>(request: string, options?: { method?: string; body?: unknown; headers?: Record<string, string> }) => Promise<T>;
  const authRedirectHeaders = () => {
    const origin = process.client ? window.location.origin : useRequestURL().origin;
    const userAgent = process.client ? window.navigator.userAgent : "";
    const redirectBase = getAuthRedirectBase(origin, userAgent);
    return isDesktopAuthRedirect(redirectBase) ? { "x-auth-redirect-to": DESKTOP_AUTH_REDIRECT } : undefined;
  };

  const me = useState<WorkspaceMe | null>("workspace:me", () => null);
  const organization = useState<WorkspaceOrganization | null>("workspace:organization", () => null);
  const users = useState<WorkspaceUser[]>("workspace:users", () => []);
  const teams = useState<WorkspaceTeam[]>("workspace:teams", () => []);

  const loaded = useState<boolean>("workspace:loaded", () => false);
  const inflight = useState<Promise<void> | null>("workspace:inflight", () => null);

  const reset = () => {
    me.value = null;
    organization.value = null;
    users.value = [];
    teams.value = [];
    loaded.value = false;
    inflight.value = null;
  };

  const patchUser = (userId: string, patch: Partial<WorkspaceUser>) => {
    const index = users.value.findIndex((u) => u.auth_user_id === userId);
    if (index < 0) return;
    users.value[index] = { ...users.value[index]!, ...patch };
  };

  const refreshOrganization = async () => {
    const data = await apiFetch<{ organization: WorkspaceOrganization | null; users: WorkspaceUser[] }>("/api/org");
    organization.value = data.organization ?? null;
    users.value = data.users ?? [];

    if (me.value) {
      me.value = { ...me.value, organization: organization.value };
    }
  };

  const refreshTeams = async () => {
    teams.value = await teamApiFetch<WorkspaceTeam[]>("/api/org/teams");
  };

  const ensure = async () => {
    if (loaded.value) return;
    if (inflight.value) return inflight.value;

    inflight.value = Promise.all([
      apiFetch<WorkspaceMe>("/api/me"),
      apiFetch<{ organization: WorkspaceOrganization | null; users: WorkspaceUser[] }>("/api/org"),
      teamApiFetch<WorkspaceTeam[]>("/api/org/teams"),
    ])
      .then(([meData, orgData, teamData]) => {
        me.value = meData;
        organization.value = orgData.organization ?? meData.organization ?? null;
        users.value = orgData.users ?? [];
        teams.value = teamData ?? [];
        loaded.value = true;
      })
      .catch((error: any) => {
        if (Number(error?.statusCode ?? error?.status ?? error?.response?.status ?? 0) !== 401) throw error;
      })
      .finally(() => {
        inflight.value = null;
      });

    return inflight.value;
  };

  const updateMe = async (body: UpdateMeInput) => {
    await apiFetch("/api/me", { method: "PATCH", body });

    if (me.value) {
      me.value = {
        ...me.value,
        first_name: body.firstName,
        last_name: body.lastName,
        avatar_path: body.avatarPath ?? null,
        description: body.description ?? null,
      };
    }

    const myId = me.value?.auth_user_id;
    if (!myId) return;

    patchUser(myId, {
      first_name: body.firstName,
      last_name: body.lastName,
      avatar_path: body.avatarPath ?? null,
      description: body.description ?? null,
    });
  };

  const updateOrganization = async (body: UpdateOrganizationInput) => {
    await apiFetch("/api/org", { method: "PATCH", body });

    const nextOrganization: WorkspaceOrganization = {
      ...(organization.value ?? {}),
      name: body.name,
      logo_path: body.logoPath ?? null,
    };

    organization.value = nextOrganization;

    if (me.value) {
      me.value = { ...me.value, organization: nextOrganization };
    }
  };

  const deleteOrganization = async () => {
    await apiFetch("/api/org", { method: "DELETE" });
    reset();
  };

  const createOrgUser = async (body: CreateOrgUserInput) => {
    const created = await apiFetch<CreateOrgUserResult>("/api/org/users", { method: "POST", body });
    await refreshOrganization();
    return created.userId;
  };

  const createTeam = async (body: CreateTeamInput) => {
    await teamApiFetch("/api/org/teams", { method: "POST", body });
    await refreshTeams();
  };

  const updateTeam = async (teamId: string, body: UpdateTeamInput) => {
    await teamApiFetch(`/api/org/teams/${teamId}`, { method: "PATCH", body });
    await refreshTeams();
  };

  const deleteTeam = async (teamId: string) => {
    await teamApiFetch(`/api/org/teams/${teamId}`, { method: "DELETE" });
    await refreshTeams();
  };

  const addTeamMember = async (teamId: string, body: AddTeamMemberInput) => {
    const prev = [...teams.value];
    const user = users.value.find((u) => u.auth_user_id === body.userId);
    if (user) {
      teams.value = teams.value.map((team) =>
        team.id !== teamId || team.members.some((member) => member.auth_user_id === body.userId)
          ? team
          : { ...team, members: [...team.members, user] },
      );
    }

    try {
      await teamApiFetch(`/api/org/teams/${teamId}/assignments`, { method: "POST", body: { ...body, relation: "member" } });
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
      teams.value = teams.value.map((team) =>
        team.id !== teamId || team.supervisors.some((supervisor) => supervisor.auth_user_id === body.userId)
          ? team
          : { ...team, supervisors: [...team.supervisors, user] },
      );
    }

    try {
      await teamApiFetch(`/api/org/teams/${teamId}/assignments`, { method: "POST", body: { ...body, relation: "supervisor" } });
      if (!user) await refreshTeams();
    } catch (error) {
      teams.value = prev;
      throw error;
    }
  };

  const removeTeamMember = async (teamId: string, userId: string) => {
    const prev = [...teams.value];
    teams.value = teams.value.map((team) => (team.id !== teamId ? team : { ...team, members: team.members.filter((member) => member.auth_user_id !== userId) }));

    try {
      await teamApiFetch(`/api/org/teams/${teamId}/assignments/member/${userId}`, { method: "DELETE" });
    } catch (error) {
      teams.value = prev;
      throw error;
    }
  };

  const removeTeamSupervisor = async (teamId: string, userId: string) => {
    const prev = [...teams.value];
    teams.value = teams.value.map((team) =>
      team.id !== teamId ? team : { ...team, supervisors: team.supervisors.filter((supervisor) => supervisor.auth_user_id !== userId) },
    );

    try {
      await teamApiFetch(`/api/org/teams/${teamId}/assignments/supervisor/${userId}`, { method: "DELETE" });
    } catch (error) {
      teams.value = prev;
      throw error;
    }
  };

  const updateOrgUser = async (userId: string, body: UpdateOrgUserInput) => {
    await apiFetch(`/api/org/users/${userId}`, { method: "PATCH", body, headers: authRedirectHeaders() });

    patchUser(userId, {
      first_name: body.firstName,
      last_name: body.lastName,
      email: body.email,
      role: body.role,
      avatar_path: body.avatarPath ?? null,
      description: body.description ?? null,
    });

    if (me.value?.auth_user_id === userId) {
      me.value = {
        ...me.value,
        first_name: body.firstName,
        last_name: body.lastName,
        email: body.email,
        role: body.role,
        avatar_path: body.avatarPath ?? null,
        description: body.description ?? null,
      };
    }
  };

  return {
    me,
    organization,
    users,
    teams,
    reset,
    ensure,
    updateMe,
    updateOrganization,
    deleteOrganization,
    createOrgUser,
    createTeam,
    updateTeam,
    deleteTeam,
    addTeamMember,
    addTeamSupervisor,
    removeTeamMember,
    removeTeamSupervisor,
    updateOrgUser,
  };
};
