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

type UpdateOrgUserInput = {
  firstName: string;
  lastName: string;
  role: Role;
  avatarPath?: string;
  description?: string;
};

const sleep = (ms = 16) => new Promise((resolve) => setTimeout(resolve, ms));
const errorStatus = (error: any) => Number(error?.statusCode ?? error?.status ?? error?.response?.status ?? 0);

export const useWorkspaceState = () => {
  const me = useState<WorkspaceMe | null>("workspace:me", () => null);
  const organization = useState<WorkspaceOrganization | null>("workspace:organization", () => null);
  const users = useState<WorkspaceUser[]>("workspace:users", () => []);

  const loaded = useState<boolean>("workspace:loaded", () => false);
  const pending = useState<boolean>("workspace:pending", () => false);

  const patchUserInList = (userId: string, patch: Partial<WorkspaceUser>) => {
    const index = users.value.findIndex((u) => u.auth_user_id === userId);
    if (index < 0) return;
    const current = users.value[index];
    if (!current) return;
    users.value[index] = { ...current, ...patch };
  };

  const patchMyOrg = (nextOrg: WorkspaceOrganization | null) => {
    if (!me.value) return;
    me.value = { ...me.value, organization: nextOrg };
  };

  const applyOrgPayload = (payload: OrgPayload) => {
    organization.value = payload.organization ?? null;
    users.value = payload.users ?? [];
  };

  const waitPending = async () => {
    while (pending.value) {
      await sleep();
    }
  };

  const ensure = async () => {
    if (loaded.value) return;
    if (pending.value) {
      await waitPending();
      if (!loaded.value) await ensure();
      return;
    }

    pending.value = true;

    try {
      const readWorkspace = () => Promise.all([$fetch<WorkspaceMe>("/api/me"), $fetch<OrgPayload>("/api/org")]);

      let data: [WorkspaceMe, OrgPayload] | null = null;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          data = await readWorkspace();
          break;
        } catch (error: any) {
          if (errorStatus(error) !== 401) throw error;
          if (attempt === 2) return;
          await sleep(120 * (attempt + 1));
        }
      }

      if (!data) return;
      const [meData, orgData] = data;

      me.value = meData;
      applyOrgPayload(orgData);

      if (!organization.value && meData.organization) {
        organization.value = meData.organization;
      }

      loaded.value = true;
    } finally {
      pending.value = false;
    }
  };

  const refresh = async () => {
    loaded.value = false;
    await ensure();
  };

  const refreshOrganization = async () => {
    const data = await $fetch<OrgPayload>("/api/org");
    applyOrgPayload(data);
    if (data.organization) {
      patchMyOrg(data.organization);
    }
  };

  const updateMe = async (body: UpdateMeInput) => {
    await $fetch("/api/me", { method: "PATCH", body });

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
    if (myId) {
      patchUserInList(myId, {
        first_name: body.firstName,
        last_name: body.lastName,
        avatar_path: body.avatarPath ?? null,
        description: body.description ?? null,
      });
    }
  };

  const updateOrganization = async (body: UpdateOrganizationInput) => {
    await $fetch("/api/org", { method: "PATCH", body });

    const nextOrg: WorkspaceOrganization = {
      ...(organization.value ?? {}),
      name: body.name,
      logo_path: body.logoPath ?? null,
    };

    organization.value = nextOrg;
    patchMyOrg(nextOrg);
  };

  const createOrgUser = async (body: CreateOrgUserInput) => {
    await $fetch("/api/org/users", { method: "POST", body });
    await refreshOrganization();
  };

  const updateOrgUser = async (userId: string, body: UpdateOrgUserInput) => {
    await $fetch(`/api/org/users/${userId}`, {
      method: "PATCH",
      body,
    });

    patchUserInList(userId, {
      first_name: body.firstName,
      last_name: body.lastName,
      role: body.role,
      avatar_path: body.avatarPath ?? null,
      description: body.description ?? null,
    });

    if (me.value?.auth_user_id === userId) {
      me.value = {
        ...me.value,
        first_name: body.firstName,
        last_name: body.lastName,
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
    loaded,
    pending,
    ensure,
    refresh,
    refreshOrganization,
    updateMe,
    updateOrganization,
    createOrgUser,
    updateOrgUser,
  };
};
