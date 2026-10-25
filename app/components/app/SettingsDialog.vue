<script setup lang="ts">
const props = defineProps<{
  modelValue: boolean;
}>();

const emit = defineEmits<{
  (e: "update:modelValue", value: boolean): void;
}>();

const { organization } = useWorkspace();

type SettingsSection = "organization" | "profile" | "notifications" | "users" | "teams" | "security" | "integrations" | "billing" | "apps" | "help";

const activeSection = ref<SettingsSection>("profile");
const releaseNotesOpen = ref(false);

watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) activeSection.value = "profile";
    else releaseNotesOpen.value = false;
  },
);
</script>

<template>
  <UModal
    :open="modelValue"
    title="Ayarlar"
    description="Organizasyon, kullanıcı, takım ve yardım ayarlarını yönetin"
    :ui="{ content: 'max-h-[85vh] max-md:min-h-[60vh] md:h-150 md:max-w-170' }"
    @update:open="emit('update:modelValue', $event)">
    <template #content>
      <div v-if="organization" class="flex h-168 overflow-y-auto">
        <AppSettingsSharedSidebar :section="activeSection" @close="emit('update:modelValue', false)" @update:section="activeSection = $event" />

        <main class="flex-1 overflow-y-auto p-6">
          <AppSettingsOrganizationSection v-if="activeSection === 'organization'" />

          <AppSettingsProfileForm v-else-if="activeSection === 'profile'" mode="self" />

          <AppSettingsNotifications v-else-if="activeSection === 'notifications'" />

          <AppSettingsAppsSection v-else-if="activeSection === 'apps'" />

          <AppSettingsUsersSection v-else-if="activeSection === 'users'" />

          <AppSettingsTeamsSection v-else-if="activeSection === 'teams'" />

          <AppSettingsSecuritySection v-else-if="activeSection === 'security'" />

          <AppSettingsIntegrationsEmailSection v-else-if="activeSection === 'integrations'" />

          <AppSettingsBillingSection v-else-if="activeSection === 'billing'" />

          <AppSettingsHelpSection v-else @open-release-notes="releaseNotesOpen = true" />
        </main>
      </div>

      <AppSettingsHelpReleaseNotesDialog v-model="releaseNotesOpen" />
    </template>
  </UModal>
</template>
