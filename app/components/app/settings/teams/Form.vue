<script setup lang="ts">
const props = defineProps<{
  team: WorkspaceTeam | null;
}>();

const emit = defineEmits<{
  (e: "back"): void;
}>();

const { activeUsers, createTeam, updateTeam, deleteTeam, addTeamMember, addTeamSupervisor, removeTeamMember, removeTeamSupervisor } = useWorkspace();

const saving = ref(false);
const deleting = ref(false);
let nameDebounceTimer: ReturnType<typeof setTimeout> | null = null;

const teamId = ref("");
const initialName = ref("");
const state = reactive({
  name: "",
  selectedUserId: "",
  users: [] as TeamDraftUser[],
});

const hasRole = (userId: string, role: TeamRole) => state.users.some((item) => item.userId === userId && item.role === role);

const showError = (error: any) => push.error(error?.data?.statusMessage || error?.data?.message || error?.statusMessage || error?.message || "Bir hata oluştu.");

watch(
  () => props.team?.id,
  () => {
    teamId.value = props.team?.id ?? "";
    initialName.value = props.team?.name ?? "";
    state.name = props.team?.name ?? "";
    state.selectedUserId = "";
    state.users = props.team
      ? [
          ...props.team.members.map((user) => ({ userId: user.auth_user_id, role: "member" as const })),
          ...props.team.supervisors.map((user) => ({ userId: user.auth_user_id, role: "supervisor" as const })),
        ]
      : [];
  },
  { immediate: true },
);

const teamUsers = computed(() => {
  const roles = new Map(state.users.map((item) => [item.userId, item.role]));
  return activeUsers.value.filter((user) => roles.has(user.auth_user_id)).map((user) => ({ ...user, teamRole: roles.get(user.auth_user_id)! }));
});

const availableUsers = computed(() => {
  const ids = new Set(teamUsers.value.map((user) => user.auth_user_id));
  return activeUsers.value.filter((user) => !ids.has(user.auth_user_id));
});

const save = () => {
  const name = state.name.trim();
  if (!name) return;

  saving.value = true;

  (!teamId.value
    ? createTeam({
        name,
        supervisorIds: state.users.filter((item) => item.role === "supervisor").map((item) => item.userId),
        memberIds: state.users.filter((item) => item.role === "member").map((item) => item.userId),
      })
    : updateTeam(teamId.value, { name })
  )
    .then(() => {
      if (!teamId.value) emit("back");
    })
    .catch(showError)
    .finally(() => {
      saving.value = false;
    });
};

const queueSave = () => {
  if (!teamId.value) return;
  if (nameDebounceTimer) clearTimeout(nameDebounceTimer);
  nameDebounceTimer = setTimeout(() => state.name.trim() && state.name.trim() !== initialName.value && save(), 450);
};

const confirmDelete = () => {
  if (!teamId.value || !confirm("Takımı silmek istiyor musun?")) return;
  deleting.value = true;
  deleteTeam(teamId.value)
    .then(() => emit("back"))
    .catch(showError)
    .finally(() => (deleting.value = false));
};

const addUser = () => {
  if (!state.selectedUserId) return;

  const userId = state.selectedUserId;
  state.users.push({ userId, role: "member" });
  state.selectedUserId = "";

  if (!teamId.value) return;

  addTeamMember(teamId.value, { userId }).catch((error) => {
    state.users = state.users.filter((item) => item.userId !== userId);
    showError(error);
  });
};

const removeUser = (userId: string) => {
  const previous = [...state.users];
  state.users = state.users.filter((item) => item.userId !== userId);

  if (!teamId.value) return;

  (async () => {
    if (previous.some((item) => item.userId === userId && item.role === "member")) {
      await removeTeamMember(teamId.value, userId);
    }
    if (previous.some((item) => item.userId === userId && item.role === "supervisor")) {
      await removeTeamSupervisor(teamId.value, userId);
    }
  })().catch((error) => {
    state.users = previous;
    showError(error);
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

  if (!teamId.value) return;

  (async () => {
    if (role === "supervisor") {
      if (!hadSupervisorRole) await addTeamSupervisor(teamId.value, { userId });
      if (hadMemberRole) await removeTeamMember(teamId.value, userId);
      return;
    }
    if (!hadMemberRole) await addTeamMember(teamId.value, { userId });
    if (hadSupervisorRole) await removeTeamSupervisor(teamId.value, userId);
  })().catch((error) => {
    state.users = previous;
    showError(error);
  });
};

onBeforeUnmount(() => {
  if (nameDebounceTimer) clearTimeout(nameDebounceTimer);
});
</script>

<template>
  <section class="space-y-6">
    <header class="flex items-center justify-between">
      <button type="button" class="flex cursor-pointer items-center gap-2 rounded-xl px-2 py-1.5 text-black/55 transition hover:bg-black/5 hover:text-black" @click="emit('back')">
        <UIcon name="i-akar-icons-arrow-left" class="size-4" />
        Takımlar
      </button>
    </header>

    <div class="space-y-4">
      <label class="flex flex-col gap-1 rounded-lg border border-black/15 p-2.5">
        <span class="text-black/40">Takım adı</span>
        <input v-model="state.name" class="w-full font-medium outline-none" @input="queueSave" @keydown.enter.prevent="save" />
      </label>

      <div class="space-y-2">
        <p class="font-medium">
          Üyeler
          <span class="ml-1 rounded-md border border-black/5 bg-black/5 px-1.5 text-sm font-medium">{{ teamUsers.length }}</span>
        </p>

        <select
          v-if="availableUsers.length && !team?.is_default"
          v-model="state.selectedUserId"
          class="w-full rounded-lg border border-black/10 bg-white px-3 py-2 outline-none"
          @change="addUser">
          <option value="">Kullanıcı seç</option>
          <option v-for="user in availableUsers" :key="user.auth_user_id" :value="user.auth_user_id">{{ user.first_name }} {{ user.last_name }}</option>
        </select>

        <div v-if="teamUsers.length" class="overflow-hidden rounded-2xl border border-black/10">
          <AppSettingsTeamsMemberRow
            v-for="user in teamUsers"
            :key="user.auth_user_id"
            :team-role="user.teamRole"
            :user="user"
            :readonly="team?.is_default"
            @remove="removeUser(user.auth_user_id)"
            @update:team-role="setUserRole(user.auth_user_id, $event)" />
        </div>

        <p v-else class="rounded-2xl border border-dashed border-black/10 px-3 py-6 text-center text-black/45">Henüz kullanıcı yok.</p>
      </div>

      <div class="flex items-center justify-between">
        <button v-if="teamId && !team?.is_default" type="button" class="button bg-red-600 px-3.5" :disabled="deleting" @click="confirmDelete">
          <span class="btn-label" :class="{ loading: deleting }">Takımı sil</span>
          <UiSpinner class="btn-loader size-4" :class="{ loading: deleting }" />
        </button>

        <div v-if="!teamId" class="ml-auto">
          <button type="button" class="button bg-blue-500 px-3.5" :disabled="saving || !state.name.trim()" @click="save">
            <span class="btn-label" :class="{ loading: saving }">Kaydet</span>
            <UiSpinner class="btn-loader size-4" :class="{ loading: saving }" />
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
