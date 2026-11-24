<script setup lang="ts">
// A team, for a manager: its name and people in a sheet. An existing team changes as it is edited (the name a moment
// after the last key), so the sheet only needs Bitti; a new one gathers everything and is made by Oluştur. Arty's
// default team can be renamed but keeps its people and can't be deleted.
const props = defineProps<{ teamId: string | null }>();

const open = defineModel<boolean>("open", { required: true });

const { activeUsers, teams, createTeam, updateTeam, deleteTeam, addTeamMember, addTeamSupervisor, removeTeamMember, removeTeamSupervisor } = useWorkspace();
const { confirm } = useConfirm();

const ROLE_GROUPS = [
  { role: "supervisor", title: "Sorumlular", description: "Takımın tüm taleplerini görür ve e-posta alır.", add: "Sorumlu ekle…" },
  { role: "member", title: "Üyeler", description: "Yalnızca kendi taleplerini görür.", add: "Üye ekle…" },
] as const;

const saving = ref(false);
let nameDebounceTimer: ReturnType<typeof setTimeout> | undefined;

const initialName = ref("");
const state = reactive({ name: "", users: [] as TeamDraftUser[] });

// Read from the workspace each time, so a rename shows here as it lands
const team = computed(() => teams.value.find((t) => t.id === props.teamId) ?? null);
const readonly = computed(() => Boolean(team.value?.is_default));

// Every opening starts from the team as it is now (or blank for a new one)
watch(open, (isOpen) => {
  if (!isOpen) return;
  initialName.value = team.value?.name ?? "";
  state.name = initialName.value;
  state.users = team.value
    ? [
        ...team.value.members.map((user) => ({ userId: user.auth_user_id, role: "member" as const })),
        ...team.value.supervisors.map((user) => ({ userId: user.auth_user_id, role: "supervisor" as const })),
      ]
    : [];
});

const hasRole = (userId: string, role: TeamRole) => state.users.some((item) => item.userId === userId && item.role === role);
const usersIn = (role: TeamRole) => activeUsers.value.filter((user) => hasRole(user.auth_user_id, role));
const available = computed(() => activeUsers.value.filter((user) => !state.users.some((item) => item.userId === user.auth_user_id)));

const create = () => {
  const name = state.name.trim();
  if (!name || saving.value) return;
  saving.value = true;
  createTeam({
    name,
    supervisorIds: state.users.filter((item) => item.role === "supervisor").map((item) => item.userId),
    memberIds: state.users.filter((item) => item.role === "member").map((item) => item.userId),
  })
    .then(() => (open.value = false))
    .catch(pushError)
    .finally(() => (saving.value = false));
};

const queueRename = () => {
  const teamId = props.teamId;
  if (!teamId) return;
  clearTimeout(nameDebounceTimer);
  nameDebounceTimer = setTimeout(() => {
    const name = state.name.trim();
    if (!name || name === initialName.value) return;
    updateTeam(teamId, { name })
      .then(() => (initialName.value = name))
      .catch(pushError);
  }, 450);
};

// People change at once on an existing team, and go back if the change fails
const addUser = (userId: string | undefined, role: TeamRole) => {
  if (!userId) return;
  state.users.push({ userId, role });
  const teamId = props.teamId;
  if (!teamId) return;
  (role === "supervisor" ? addTeamSupervisor : addTeamMember)(teamId, { userId }).catch((error) => {
    state.users = state.users.filter((item) => item.userId !== userId);
    pushError(error);
  });
};

const removeUser = (userId: string) => {
  const previous = [...state.users];
  state.users = state.users.filter((item) => item.userId !== userId);
  const teamId = props.teamId;
  if (!teamId) return;

  (async () => {
    if (previous.some((item) => item.userId === userId && item.role === "member")) await removeTeamMember(teamId, userId);
    if (previous.some((item) => item.userId === userId && item.role === "supervisor")) await removeTeamSupervisor(teamId, userId);
  })().catch((error) => {
    state.users = previous;
    pushError(error);
  });
};

const setUserRole = (userId: string, role: TeamRole) => {
  const hadMemberRole = hasRole(userId, "member");
  const hadSupervisorRole = hasRole(userId, "supervisor");
  const currentRole = hadSupervisorRole ? "supervisor" : hadMemberRole ? "member" : null;
  if (!currentRole) return;
  if (currentRole === role && !(hadMemberRole && hadSupervisorRole)) return;

  const previous = [...state.users];
  state.users = [...state.users.filter((item) => item.userId !== userId), { userId, role }];
  const teamId = props.teamId;
  if (!teamId) return;

  (async () => {
    if (role === "supervisor") {
      if (!hadSupervisorRole) await addTeamSupervisor(teamId, { userId });
      if (hadMemberRole) await removeTeamMember(teamId, userId);
      return;
    }
    if (!hadMemberRole) await addTeamMember(teamId, { userId });
    if (hadSupervisorRole) await removeTeamSupervisor(teamId, userId);
  })().catch((error) => {
    state.users = previous;
    pushError(error);
  });
};

const confirmDelete = async () => {
  const teamId = props.teamId;
  if (!teamId) return;
  const confirmed = await confirm({
    title: `${team.value?.name} takımı silinsin mi?`,
    description: "Takımdaki kişiler organizasyonda kalır.",
    confirmText: "Takımı sil",
    tone: "danger",
  });
  if (!confirmed) return;
  deleteTeam(teamId)
    .then(() => (open.value = false))
    .catch(pushError);
};

onBeforeUnmount(() => clearTimeout(nameDebounceTimer));
</script>

<template>
  <AppSettingsSharedSheet v-model:open="open" :title="teamId ? (team?.name ?? initialName) : 'Takım ekle'" :description="`${state.users.length} kişi`" prevent-auto-focus>
    <form id="team-form" @submit.prevent="teamId ? (open = false) : create()">
      <AppSettingsSharedGroup>
        <AppSettingsSharedRow as="label" label="Takım adı">
          <input v-model="state.name" class="settings-field" required @input="queueRename" />
        </AppSettingsSharedRow>
      </AppSettingsSharedGroup>

      <AppSettingsSharedGroup v-for="group in ROLE_GROUPS" :key="group.role" :title="group.title" :description="group.description">
        <AppSettingsTeamsMemberRow
          v-for="user in usersIn(group.role)"
          :key="user.auth_user_id"
          :user="user"
          :team-role="group.role"
          :readonly="readonly"
          @remove="removeUser(user.auth_user_id)"
          @update:team-role="setUserRole(user.auth_user_id, $event)" />

        <AppSettingsSharedPersonMenu
          v-if="!readonly && available.length"
          :users="available"
          :label="group.add"
          row
          :model-value="undefined"
          @update:model-value="addUser($event, group.role)">
          <span class="grid size-7 place-items-center rounded-full bg-blue-500/10">
            <UiSystemIcon name="plus" weight="medium" class="size-3" />
          </span>
          {{ group.add }}
        </AppSettingsSharedPersonMenu>
      </AppSettingsSharedGroup>
    </form>

    <template #leading>
      <button v-if="teamId && !readonly" type="button" class="push-button text-red-600" @click="confirmDelete">Takımı sil…</button>
    </template>
    <template #actions>
      <template v-if="teamId">
        <button type="submit" form="team-form" class="push-button push-button-default">Bitti</button>
      </template>
      <template v-else>
        <button type="button" class="push-button" @click="open = false">Vazgeç</button>
        <button type="submit" form="team-form" class="push-button push-button-default" :disabled="!state.name.trim() || saving">Oluştur</button>
      </template>
    </template>
  </AppSettingsSharedSheet>
</template>
