<script setup lang="ts">
const { me, teams, updateNotifications } = useWorkspace();

const saving = ref(false);

const supervisedTeams = computed(() => teams.value.filter((team) => team.supervisors.some((s) => s.auth_user_id === me.value?.auth_user_id)));

const assignedEnabled = ref(true);
const mentionEnabled = ref(true);
const teamPrefs = ref<Record<string, boolean>>({});

const syncForm = () => {
  assignedEnabled.value = me.value?.assigned_ticket_notifications !== false;
  mentionEnabled.value = me.value?.mention_notifications !== false;
  const prefs = me.value?.supervised_team_notifications ?? {};
  const next: Record<string, boolean> = {};
  for (const team of supervisedTeams.value) {
    next[team.id] = prefs[team.id] !== false;
  }
  teamPrefs.value = next;
};

watch(() => [me.value?.auth_user_id, supervisedTeams.value.length] as const, syncForm, { immediate: true });

const save = async () => {
  if (saving.value) return;
  saving.value = true;
  await updateNotifications({
    assignedTicketNotifications: assignedEnabled.value,
    supervisedTeamNotifications: { ...teamPrefs.value },
    mentionNotifications: mentionEnabled.value,
  })
    .then(() => push.success("Bildirim ayarları kaydedildi."))
    .catch((e: any) => push.error(e?.data?.statusMessage || e?.data?.message || e?.message || "Bir hata oluştu."))
    .finally(() => (saving.value = false));
};
</script>

<template>
  <section class="space-y-6">
    <header>
      <p class="text-base font-medium">Bildirimler</p>
    </header>

    <div class="space-y-3">
      <p class="text-xs font-medium tracking-wide text-black/40 uppercase">Talepler</p>

      <div class="flex items-center justify-between rounded-lg border border-black/15 p-3">
        <div>
          <p class="text-sm font-medium">Bana atananlar</p>
          <p class="text-xs text-black/40">Size atanan talepler için e-posta alın.</p>
        </div>
        <button
          type="button"
          class="relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none"
          :class="assignedEnabled ? 'bg-black' : 'bg-black/20'"
          @click="assignedEnabled = !assignedEnabled">
          <span
            class="pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200"
            :class="assignedEnabled ? 'translate-x-4' : 'translate-x-0'" />
        </button>
      </div>

      <div class="flex items-center justify-between rounded-lg border border-black/15 p-3">
        <div>
          <p class="text-sm font-medium">Mention bildirimleri</p>
          <p class="text-xs text-black/40">Sizi etiketleyen talepler için e-posta alın.</p>
        </div>
        <button
          type="button"
          class="relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none"
          :class="mentionEnabled ? 'bg-black' : 'bg-black/20'"
          @click="mentionEnabled = !mentionEnabled">
          <span
            class="pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200"
            :class="mentionEnabled ? 'translate-x-4' : 'translate-x-0'" />
        </button>
      </div>
    </div>

    <div v-if="supervisedTeams.length" class="space-y-3">
      <p class="text-xs font-medium tracking-wide text-black/40 uppercase">Sorumlu olduğum takımlar</p>
      <p class="text-xs text-black/40">Seçili takımlardaki üyelere açılan talepler için e-posta alın.</p>

      <div class="space-y-2">
        <div v-for="team in supervisedTeams" :key="team.id" class="flex items-center justify-between rounded-lg border border-black/15 p-3">
          <div>
            <p class="text-sm font-medium">{{ team.name }}</p>
            <p class="text-xs text-black/40">{{ team.members.length + team.supervisors.length }} üye</p>
          </div>
          <button
            type="button"
            class="relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none"
            :class="teamPrefs[team.id] !== false ? 'bg-black' : 'bg-black/20'"
            @click="teamPrefs[team.id] = !teamPrefs[team.id]">
            <span
              class="pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200"
              :class="teamPrefs[team.id] !== false ? 'translate-x-4' : 'translate-x-0'" />
          </button>
        </div>
      </div>
    </div>

    <div class="flex justify-end">
      <button class="button bg-blue-500 px-3.5" :disabled="saving" @click="save">
        <span class="btn-label" :class="{ loading: saving }">Kaydet</span>
        <UiSpinner class="btn-loader size-4" :class="{ loading: saving }" />
      </button>
    </div>
  </section>
</template>
