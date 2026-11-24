<script setup lang="ts">
// Ayarlar as macOS 27's System Settings window: the sidebar and the open pane. It opens again on the pane last looked at
// (HIG); ⌘, opens it (AppSidebar).
// squircle-2xl! outranks the rounded-2xl app.config gives every modal: tailwind-merge doesn't know they collide.
const open = defineModel<boolean>({ required: true });

const { me, organization } = useWorkspace();

const section = ref<SettingsSection>("profile");

const go = (key: SettingsSection) => {
  section.value = key;
};

provide(SETTINGS_NAVIGATION, { section, go });

// Someone no longer a manager loses the organization's panes
watch(
  () => me.value?.role,
  (role) => {
    if (role !== "manager" && settingsPane(section.value).managerOnly) section.value = "profile";
  },
);
</script>

<template>
  <UModal
    v-model:open="open"
    title="Ayarlar"
    description="Profil, bildirim, organizasyon ve yardım ayarları"
    :ui="{ content: 'h-[min(42.5rem,calc(100dvh-3rem))] max-h-none w-[calc(100vw-2rem)] max-w-215 divide-y-0 bg-transparent squircle-2xl! sm:max-h-none' }">
    <template #content>
      <div v-if="organization" class="flex h-full">
        <AppSettingsSharedSidebar @close="open = false" />

        <AppSettingsProfilePane v-if="section === 'profile'" />
        <AppSettingsNotifications v-else-if="section === 'notifications'" />
        <AppSettingsAppsSection v-else-if="section === 'apps'" />
        <AppSettingsOrganizationSection v-else-if="section === 'organization'" />
        <AppSettingsUsersSection v-else-if="section === 'users'" />
        <AppSettingsTeamsSection v-else-if="section === 'teams'" />
        <AppSettingsBillingSection v-else-if="section === 'billing'" />
        <AppSettingsIntegrationsEmailSection v-else-if="section === 'integrations'" />
        <AppSettingsHelpSection v-else />
      </div>
    </template>
  </UModal>
</template>
