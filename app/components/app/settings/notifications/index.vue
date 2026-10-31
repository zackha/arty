<script setup lang="ts">
const { me, teams, updateNotifications } = useWorkspace();

const saving = ref(false);

const supervisedTeams = computed(() => teams.value.filter((team) => team.supervisors.some((s) => s.auth_user_id === me.value?.auth_user_id)));

const assignedEnabled = ref(true);
const mentionEnabled = ref(true);
const briefEmailEnabled = ref(true);
const teamPrefs = ref<Record<string, boolean>>({});

const syncForm = () => {
  assignedEnabled.value = me.value?.assigned_ticket_notifications !== false;
  mentionEnabled.value = me.value?.mention_notifications !== false;
  briefEmailEnabled.value = me.value?.brief_email_notifications !== false;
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
    briefEmailNotifications: briefEmailEnabled.value,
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

      <AppSettingsNotificationsOption v-model="assignedEnabled" title="Bana atananlar" description="Size atanan talepler için e-posta alın." />
      <AppSettingsNotificationsOption v-model="mentionEnabled" title="Mention bildirimleri" description="Sizi etiketleyen talepler için e-posta alın." />
    </div>

    <div class="space-y-3">
      <p class="text-xs font-medium tracking-wide text-black/40 uppercase">Günlük özet</p>

      <AppSettingsNotificationsOption v-model="briefEmailEnabled" title="Sabah e-postası" description="Hafta içi sizden bekleyen iş olduğunda özeti e-posta ile alın." />
    </div>

    <div v-if="supervisedTeams.length" class="space-y-3">
      <p class="text-xs font-medium tracking-wide text-black/40 uppercase">Sorumlu olduğum takımlar</p>
      <p class="text-xs text-black/40">Seçili takımlardaki üyelere açılan talepler için e-posta alın.</p>

      <div class="space-y-2">
        <AppSettingsNotificationsOption
          v-for="team in supervisedTeams"
          :key="team.id"
          v-model="teamPrefs[team.id]!"
          :title="team.name"
          :description="`${team.members.length + team.supervisors.length} üye`" />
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
