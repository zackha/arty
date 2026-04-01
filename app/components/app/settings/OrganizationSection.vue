<script setup lang="ts">
const props = defineProps<{
  organization: WorkspaceOrganization;
  organizationName: string;
  organizationLogoUrl: string;
  saving: boolean;
  userCount: number;
}>();

const emit = defineEmits<{
  (e: "close-settings"): void;
  (e: "remove-logo"): void;
  (e: "save-name"): void;
  (e: "select-logo", value: File): void;
  (e: "update:organization-name", value: string): void;
}>();

const deleteOpen = ref(false);

const onNameInput = (event: Event) => {
  emit("update:organization-name", String((event.target as HTMLInputElement).value ?? ""));
  emit("save-name");
};
</script>

<template>
  <section class="space-y-6">
    <header class="flex items-center justify-between">
      <p class="text-base font-medium">Hesap Bilgileri</p>
      <UiSpinner v-if="saving" class="size-4 text-black/40" />
    </header>

    <div class="flex flex-col items-center gap-4 pt-2">
      <UiImageUploadField
        :preview-url="organizationLogoUrl"
        preview-alt="Logo"
        select-label="Logo seç"
        remove-label="Logoyu kaldır"
        @remove="emit('remove-logo')"
        @select="emit('select-logo', $event)">
        <template #preview>
          <UAvatar :src="organizationLogoUrl" :alt="organizationName || organization.name" size="3xl" class="size-30 shadow-xl" />
        </template>
      </UiImageUploadField>

      <label class="flex w-full flex-col gap-1 rounded-lg border border-black/15 p-2.5">
        <span class="text-black/30">Organizasyon adı</span>
        <input
          :value="organizationName"
          placeholder="Organizasyon adı"
          class="w-full font-medium outline-none"
          @input="onNameInput" />
      </label>

      <section class="w-full space-y-4">
        <AppSettingsOrganizationOverviewCard :user-count="userCount" />
        <AppSettingsOrganizationUpgradeCard />
        <AppSettingsOrganizationDangerZone @delete="deleteOpen = true" />
      </section>
    </div>

    <AppSettingsDeleteOrganizationDialog
      :model-value="deleteOpen"
      :organization-name="organizationName || organization.name || ''"
      @deleted="emit('close-settings')"
      @update:model-value="deleteOpen = $event" />
  </section>
</template>
