<script setup lang="ts">
import { toast } from "vue-sonner";

const props = defineProps<{
  modelValue: boolean;
  team: WorkspaceTeam | null;
}>();

const emit = defineEmits<{
  (e: "update:modelValue", value: boolean): void;
}>();

const { users, createTeam, updateTeam, deleteTeam, addTeamMember, addTeamSupervisor, removeTeamMember, removeTeamSupervisor } = useWorkspace();

const saving = ref(false);
let nameDebounceTimer: ReturnType<typeof setTimeout> | null = null;

const teamId = ref("");
const initialName = ref("");
const state = reactive({
  name: "",
  selectedUserId: "",
  users: [] as TeamDraftUser[],
});

const hasRole = (userId: string, role: TeamRole) => state.users.some((item) => item.userId === userId && item.role === role);

const close = () => {
  emit("update:modelValue", false);
  teamId.value = "";
  initialName.value = "";
  state.name = "";
  state.selectedUserId = "";
  state.users = [];
};

watch(
  () => [props.modelValue, props.team?.id] as const,
  ([isOpen]) => {
    if (!isOpen) return;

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
  return users.value.filter((user) => roles.has(user.auth_user_id)).map((user) => ({ ...user, teamRole: roles.get(user.auth_user_id)! }));
});

const availableUsers = computed(() => {
  const ids = new Set(teamUsers.value.map((user) => user.auth_user_id));
  return users.value.filter((user) => !ids.has(user.auth_user_id));
});

const showError = (error: any) => toast.error(error?.data?.statusMessage || error?.data?.message || error?.statusMessage || error?.message || "Bir hata oluştu.");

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
      if (!teamId.value) close();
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

  deleteTeam(teamId.value)
    .then(() => close())
    .catch(showError);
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

const modalTitle = computed(() => (teamId.value ? "Takımı düzenle" : "Takım oluştur"));
const modalDescription = computed(() => (teamId.value ? "Takım adını, üyeleri ve yetkilileri yönetin" : "Yeni bir takım oluşturup üyelerini belirleyin"));
</script>

<template>
  <UModal :open="modelValue" :title="modalTitle" :description="modalDescription" @update:open="emit('update:modelValue', $event)">
    <template #content>
      <section class="max-h-[75vh] space-y-3 overflow-y-auto p-6">
        <header class="flex items-center justify-between">
          <div>
            <p class="font-semibold">{{ teamId ? "Takımı düzenle" : "Takım oluştur" }}</p>
          </div>

          <button type="button" class="inline-flex size-9 items-center justify-center rounded-xl transition hover:bg-black/5" aria-label="Takım modalını kapat" @click="close">
            <UIcon name="i-akar-icons-cross" class="size-4" />
          </button>
        </header>

        <div class="space-y-4">
          <label class="flex flex-col gap-1 rounded-lg border border-black/15 p-2.5">
            <span class="text-black/40">Takım adı</span>
            <input v-model="state.name" class="w-full font-medium outline-none" @input="queueSave" @keydown.enter.prevent="save" />
          </label>

          <div class="space-y-2">
            <p class="font-semibold">Takım Üyeleri {{ teamUsers.length }}</p>

            <select v-if="availableUsers.length" v-model="state.selectedUserId" class="w-full rounded-lg border border-black/10 bg-white px-3 py-2 outline-none" @change="addUser">
              <option value="">Kullanıcı seç</option>
              <option v-for="user in availableUsers" :key="user.auth_user_id" :value="user.auth_user_id">{{ user.first_name }} {{ user.last_name }}</option>
            </select>

            <div v-if="teamUsers.length" class="overflow-hidden rounded-2xl border border-black/10">
              <AppSettingsTeamMemberRow
                v-for="user in teamUsers"
                :key="user.auth_user_id"
                :team-role="user.teamRole"
                :user="user"
                @remove="removeUser(user.auth_user_id)"
                @update:team-role="setUserRole(user.auth_user_id, $event)" />
            </div>

            <p v-else class="rounded-2xl border border-dashed border-black/10 px-3 py-6 text-center text-black/45">Henüz kullanıcı yok.</p>
          </div>

          <div v-if="!teamId" class="flex justify-end">
            <button type="button" class="rounded-lg bg-black px-3 py-2 text-white disabled:opacity-50" :disabled="saving || !state.name.trim()" @click="save">
              {{ saving ? "Kaydediliyor" : "Oluştur" }}
            </button>
          </div>

          <div v-if="teamId">
            <button type="button" class="cursor-pointer rounded-full bg-red-700 px-3 py-1 font-medium text-white transition hover:opacity-80" @click="confirmDelete">
              Takımı sil
            </button>
          </div>
        </div>
      </section>
    </template>
  </UModal>
</template>
