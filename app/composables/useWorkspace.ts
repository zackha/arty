type Role = "staff" | "manager";

type WorkspaceOrganization = {
  id?: string;
  name?: string;
  logo_path?: string | null;
  created_at?: string;
};

type WorkspaceUser = {
  auth_user_id: string;
  id?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  role?: Role;
  org_id?: string;
  avatar_path?: string | null;
  description?: string | null;
  created_at?: string;
};

type WorkspaceMe = WorkspaceUser & {
  organization?: WorkspaceOrganization | null;
};

type OrgPayload = {
  organization: WorkspaceOrganization | null;
  users: WorkspaceUser[];
};

type UpdateMeInput = {
  firstName: string;
  lastName: string;
  avatarPath?: string;
  description?: string;
};

type UpdateOrganizationInput = {
  name: string;
  logoPath?: string;
};

type CreateOrgUserInput = {
  firstName: string;
  lastName: string;
  email: string;
  description?: string;
  role?: Role;
};

type CreateOrgUserResult = {
  ok: boolean;
  userId: string;
};

type UpdateOrgUserInput = {
  firstName: string;
  lastName: string;
  email: string;
  role: Role;
  avatarPath?: string;
  description?: string;
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const statusOf = (error: any) => Number(error?.statusCode ?? error?.status ?? error?.response?.status ?? 0);

export const useWorkspace = () => {
  const apiFetch = useRequestFetch();

  const me = useState<WorkspaceMe | null>("workspace:me", () => null);
  const organization = useState<WorkspaceOrganization | null>("workspace:organization", () => null);
  const users = useState<WorkspaceUser[]>("workspace:users", () => []);

  const loaded = useState<boolean>("workspace:loaded", () => false);
  const inflight = useState<Promise<void> | null>("workspace:inflight", () => null);

  const reset = () => {
    me.value = null;
    organization.value = null;
    users.value = [];
    loaded.value = false;
    inflight.value = null;
  };

  const patchUser = (userId: string, patch: Partial<WorkspaceUser>) => {
    const index = users.value.findIndex((u) => u.auth_user_id === userId);
    if (index < 0) return;

    const current = users.value[index];
    if (!current) return;

    users.value[index] = { ...current, ...patch };
  };

  const applyWorkspace = (meData: WorkspaceMe, orgData: OrgPayload) => {
    me.value = meData;
    organization.value = orgData.organization ?? meData.organization ?? null;
    users.value = orgData.users ?? [];
  };

  const readWorkspace = () => Promise.all([apiFetch<WorkspaceMe>("/api/me"), apiFetch<OrgPayload>("/api/org")]);

  const refreshOrganization = async () => {
    const data = await apiFetch<OrgPayload>("/api/org");
    organization.value = data.organization ?? null;
    users.value = data.users ?? [];

    if (me.value) {
      me.value = { ...me.value, organization: organization.value };
    }
  };

  const ensure = async () => {
    if (loaded.value) return;
    if (inflight.value) return inflight.value;

    inflight.value = (async () => {
      for (const delay of [0, 120, 240]) {
        if (delay) await sleep(delay);

        try {
          const [meData, orgData] = await readWorkspace();
          applyWorkspace(meData, orgData);
          loaded.value = true;
          return;
        } catch (error: any) {
          if (statusOf(error) !== 401) throw error;
        }
      }
    })().finally(() => {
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

  const createOrgUser = async (body: CreateOrgUserInput) => {
    const created = await apiFetch<CreateOrgUserResult>("/api/org/users", { method: "POST", body });
    await refreshOrganization();
    return created.userId;
  };

  const updateOrgUser = async (userId: string, body: UpdateOrgUserInput) => {
    await apiFetch(`/api/org/users/${userId}`, { method: "PATCH", body });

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
    reset,
    ensure,
    updateMe,
    updateOrganization,
    createOrgUser,
    updateOrgUser,
  };
};
