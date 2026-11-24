<script setup lang="ts">
// E-posta bildirimleri: each switch saves the moment it flips (HIG: settings take effect at once) and flips back if
// saving fails. Saves run one after another with the switches as they are then, so quick flips land in order.
const { me, teams, updateNotifications } = useWorkspace();

const supervisedTeams = computed(() => teams.value.filter((team) => team.supervisors.some((s) => s.auth_user_id === me.value?.auth_user_id)));

const state = reactive({ assigned: true, mention: true, brief: true, teams: {} as Record<string, boolean> });

const sync = () => {
  state.assigned = me.value?.assigned_ticket_notifications !== false;
  state.mention = me.value?.mention_notifications !== false;
  state.brief = me.value?.brief_email_notifications !== false;
  const prefs = me.value?.supervised_team_notifications ?? {};
  state.teams = Object.fromEntries(supervisedTeams.value.map((team) => [team.id, prefs[team.id] !== false]));
};

watch(() => [me.value?.auth_user_id, supervisedTeams.value.length] as const, sync, { immediate: true });

let saving = Promise.resolve();
const save = () => {
  saving = saving
    .then(() =>
      updateNotifications({
        assignedTicketNotifications: state.assigned,
        supervisedTeamNotifications: { ...state.teams },
        mentionNotifications: state.mention,
        briefEmailNotifications: state.brief,
      }),
    )
    .catch((error) => {
      pushError(error);
      sync();
    });
};

const set = (key: "assigned" | "mention" | "brief", value: boolean) => {
  state[key] = value;
  save();
};

const setTeam = (teamId: string, value: boolean) => {
  state.teams[teamId] = value;
  save();
};
</script>

<template>
  <AppSettingsSharedPane>
    <AppSettingsSharedSummary title="E-posta bildirimleri" description="Arty'nin sana hangi durumlarda e-posta göndereceğini seç." />

    <AppSettingsSharedGroup title="Talepler">
      <AppSettingsSharedRow label="Bana atananlar" description="Bir talep sana atandığında">
        <AppSettingsSharedSwitch label="Bana atananlar" :model-value="state.assigned" @update:model-value="set('assigned', $event)" />
      </AppSettingsSharedRow>
      <AppSettingsSharedRow label="Bahsedildiğimde" description="Biri seni @ ile etiketlediğinde">
        <AppSettingsSharedSwitch label="Bahsedildiğimde" :model-value="state.mention" @update:model-value="set('mention', $event)" />
      </AppSettingsSharedRow>
    </AppSettingsSharedGroup>

    <AppSettingsSharedGroup title="Günlük özet">
      <AppSettingsSharedRow label="Sabah e-postası" description="Hafta içi sabahları, senden bekleyen iş varsa">
        <AppSettingsSharedSwitch label="Sabah e-postası" :model-value="state.brief" @update:model-value="set('brief', $event)" />
      </AppSettingsSharedRow>
    </AppSettingsSharedGroup>

    <AppSettingsSharedGroup v-if="supervisedTeams.length" title="Sorumlu olduğum takımlar" description="Bu takımların üyelerine açılan talepler için de e-posta alırsın.">
      <AppSettingsSharedRow v-for="team in supervisedTeams" :key="team.id" :label="team.name" :description="`${team.members.length + team.supervisors.length} kişi`">
        <AppSettingsSharedSwitch :label="team.name" :model-value="state.teams[team.id] ?? true" @update:model-value="setTeam(team.id, $event)" />
      </AppSettingsSharedRow>
    </AppSettingsSharedGroup>
  </AppSettingsSharedPane>
</template>
