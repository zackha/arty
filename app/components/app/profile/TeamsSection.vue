<script setup lang="ts">
import { toast } from "vue-sonner";

const props = defineProps<{
  mode: AppProfileMode;
  open: boolean;
  userId?: string | null;
}>();

const selectedTeamIds = defineModel<string[]>("selectedTeamIds", { required: true });

const { me, teams, addTeamMember, removeTeamMember, removeTeamSupervisor } = useWorkspace();

const teamSelection = ref("");
const teamSavingKey = ref("");

const hasTeamUser = (team: WorkspaceTeam, userId?: string | null) =>
  Boolean(userId) && (team.members.some((member) => member.auth_user_id === userId) || team.supervisors.some((supervisor) => supervisor.auth_user_id === userId));

const selectedUserTeams = computed(() => {
  if (props.mode !== "edit" || !props.userId) return [];
  return teams.value.filter((team) => hasTeamUser(team, props.userId));
});

const selfTeams = computed(() => {
  if (props.mode !== "self" || !me.value?.auth_user_id) return [];
  return teams.value.filter((team) => hasTeamUser(team, me.value?.auth_user_id));
});

const createUserTeams = computed(() => {
  if (props.mode !== "create") return [];
  const ids = new Set(selectedTeamIds.value);
  return teams.value.filter((team) => ids.has(team.id));
});

const visibleTeams = computed(() => {
  if (props.mode === "create") return createUserTeams.value;
  if (props.mode === "edit") return selectedUserTeams.value;
  if (props.mode === "self") return selfTeams.value;
  return [];
});

const availableTeams = computed(() => {
  if (props.mode === "self") return [];
  if (props.mode === "edit" && !props.userId) return [];

  const ids = new Set(visibleTeams.value.map((team) => team.id));
  return teams.value.filter((team) => !ids.has(team.id));
});

const addSelectedUserToTeam = async () => {
  if (!teamSelection.value) return;

  if (props.mode === "create") {
    selectedTeamIds.value = [...selectedTeamIds.value, teamSelection.value];
    teamSelection.value = "";
    return;
  }

  if (props.mode !== "edit" || !props.userId) return;

  teamSavingKey.value = `${teamSelection.value}:${props.userId}:add`;

  try {
    await addTeamMember(teamSelection.value, { userId: props.userId });
    teamSelection.value = "";
  } catch (error: any) {
    const message = error?.data?.statusMessage || error?.data?.message || error?.statusMessage || error?.message || "Bir hata oluştu.";
    toast.error(message);
  } finally {
    teamSavingKey.value = "";
  }
};

const removeSelectedUserFromTeam = async (teamId: string) => {
  if (props.mode === "create") {
    selectedTeamIds.value = selectedTeamIds.value.filter((id) => id !== teamId);
    return;
  }

  if (props.mode !== "edit" || !props.userId) return;

  teamSavingKey.value = `${teamId}:${props.userId}:remove`;

  try {
    const team = teams.value.find((item) => item.id === teamId);
    if (team?.members.some((member) => member.auth_user_id === props.userId)) {
      await removeTeamMember(teamId, props.userId);
    }

    if (team?.supervisors.some((supervisor) => supervisor.auth_user_id === props.userId)) {
      await removeTeamSupervisor(teamId, props.userId);
    }
  } catch (error: any) {
    const message = error?.data?.statusMessage || error?.data?.message || error?.statusMessage || error?.message || "Bir hata oluştu.";
    toast.error(message);
  } finally {
    teamSavingKey.value = "";
  }
};

watch(
  () => [props.open, props.mode, props.userId] as const,
  ([isOpen]) => {
    if (!isOpen) return;
    teamSelection.value = "";
    teamSavingKey.value = "";
  },
  { immediate: true },
);
</script>

<template>
  <div class="flex flex-col space-y-3 rounded-lg border border-black/15 p-2.5">
    <label class="text-black/40"> Takımlar </label>

    <div v-if="visibleTeams.length" class="flex flex-wrap gap-2">
      <div v-for="team in visibleTeams" :key="team.id" class="inline-flex items-center gap-2 rounded-full bg-black/5 px-2.5 py-1">
        <span>{{ team.name }}</span>
        <span class="text-black/45">{{ team.members.length }} üye</span>
        <button
          v-if="mode !== 'self'"
          type="button"
          class="text-black/40 transition hover:text-red-600"
          :disabled="mode === 'edit' && teamSavingKey === `${team.id}:${userId}:remove`"
          @click="removeSelectedUserFromTeam(team.id)">
          <UIcon name="i-akar-icons-cross" class="size-3" />
        </button>
      </div>
    </div>

    <p v-else class="text-black/45">
      {{ mode === "create" ? "Henüz takım seçilmedi." : mode === "self" ? "Henüz bir takıma dahil değilsin." : "Henüz takımı yok." }}
    </p>

    <div v-if="mode !== 'self' && availableTeams.length" class="flex items-center gap-2">
      <select v-model="teamSelection" class="min-w-0 flex-1 rounded-lg border border-black/10 bg-white px-3 py-2 outline-none">
        <option value="">Takım seç</option>
        <option v-for="team in availableTeams" :key="team.id" :value="team.id">{{ team.name }}</option>
      </select>

      <button
        type="button"
        class="rounded-lg border border-black/10 px-3 py-2 disabled:opacity-50"
        :disabled="!teamSelection || (mode === 'edit' && teamSavingKey === `${teamSelection}:${userId}:add`)"
        @click="addSelectedUserToTeam">
        Takıma ekle
      </button>
    </div>

    <p v-if="mode === 'self'" class="text-center text-black/30">Kullanıcı bilgileriniz sistem genelinde ticket ve mesajlarda görünür.</p>
  </div>
</template>
