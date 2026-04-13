<script setup lang="ts">
import { toast } from "vue-sonner";

const { getPublicUrl, uploadOrgLogo, removeFromBucket } = useFileStorage();

const props = defineProps<{
  modelValue: boolean;
}>();

const emit = defineEmits<{
  (e: "update:modelValue", value: boolean): void;
}>();

const { organization, users, updateOrganization } = useWorkspace();

type SettingsSection = "organization" | "profile" | "users" | "teams" | "security" | "help";

const activeSection = ref<SettingsSection>("organization");
const releaseNotesOpen = ref(false);

const orgSaving = ref(false);
const orgSaveQueued = ref(false);
let orgNameDebounceTimer: ReturnType<typeof setTimeout> | null = null;

const orgSelectedFile = ref<File | null>(null);
const orgPreviewUrl = ref("");
const orgRemoveLogo = ref(false);
const orgForm = reactive({ name: "", logoPath: "" });
const initialOrgLogoPath = ref("");

const resetOrgTransient = () => {
  orgSelectedFile.value = null;

  if (orgPreviewUrl.value) URL.revokeObjectURL(orgPreviewUrl.value);

  orgPreviewUrl.value = "";
  orgRemoveLogo.value = false;
};

const syncOrgForm = () => {
  if (!organization.value) return;

  activeSection.value = "organization";
  orgForm.name = organization.value.name ?? "";
  orgForm.logoPath = organization.value.logo_path ?? "";
  initialOrgLogoPath.value = orgForm.logoPath;
  resetOrgTransient();
};

watch(
  [() => props.modelValue, () => organization.value?.id],
  ([isOpen, orgId], [wasOpen, previousOrgId]) => {
    if (!isOpen || (wasOpen && orgId === previousOrgId)) return;
    syncOrgForm();
  },
  { immediate: true },
);

const queueOrganizationSave = () => {
  if (!props.modelValue || !organization.value) return;
  if (orgNameDebounceTimer) clearTimeout(orgNameDebounceTimer);

  orgNameDebounceTimer = setTimeout(() => {
    const name = orgForm.name.trim();
    if (!props.modelValue || !organization.value || !name || name === (organization.value.name ?? "")) return;
    void saveOrganizationInfo();
  }, 450);
};

const orgLogoUrl = computed(() => orgPreviewUrl.value || (!orgRemoveLogo.value && orgForm.logoPath ? getPublicUrl("org-logos", orgForm.logoPath) : ""));

const onOrgFileChange = (file: File) => {
  orgSelectedFile.value = file;
  orgRemoveLogo.value = false;

  if (orgPreviewUrl.value) URL.revokeObjectURL(orgPreviewUrl.value);

  orgPreviewUrl.value = URL.createObjectURL(file);
  void saveOrganizationInfo();
};

const markOrgLogoForRemoval = () => {
  orgSelectedFile.value = null;
  orgPreviewUrl.value = "";
  orgRemoveLogo.value = true;
  void saveOrganizationInfo();
};

const saveOrganizationInfo = async () => {
  const nextName = orgForm.name.trim();
  if (!organization.value?.id || !nextName) return;

  if (orgSaving.value) {
    orgSaveQueued.value = true;
    return;
  }

  orgSaving.value = true;
  const previousName = organization.value.name ?? "";
  const previousLogoPath = organization.value.logo_path ?? "";

  try {
    const oldLogoPath = initialOrgLogoPath.value;
    let newLogoPath = orgForm.logoPath;

    if (orgSelectedFile.value) {
      newLogoPath = await uploadOrgLogo(organization.value.id, orgSelectedFile.value, true);
    }

    if (orgRemoveLogo.value) newLogoPath = "";

    organization.value = {
      ...organization.value,
      name: nextName,
      logo_path: newLogoPath || null,
    };

    await updateOrganization({
      name: nextName,
      logoPath: newLogoPath,
    });

    if (oldLogoPath && oldLogoPath !== newLogoPath) {
      await removeFromBucket("org-logos", [oldLogoPath]);
    }

    initialOrgLogoPath.value = newLogoPath;
    orgForm.logoPath = newLogoPath;
    resetOrgTransient();
  } catch (error: any) {
    organization.value = {
      ...organization.value,
      name: previousName,
      logo_path: previousLogoPath || null,
    };
    toast.error(error?.data?.statusMessage || error?.data?.message || error?.statusMessage || error?.message || "Bir hata oluştu.");
  } finally {
    orgSaving.value = false;

    if (orgSaveQueued.value) {
      orgSaveQueued.value = false;
      void saveOrganizationInfo();
    }
  }
};

onBeforeUnmount(() => {
  if (orgNameDebounceTimer) clearTimeout(orgNameDebounceTimer);
  if (orgPreviewUrl.value) URL.revokeObjectURL(orgPreviewUrl.value);
});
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
        <AppSettingsSidebar :section="activeSection" @close="emit('update:modelValue', false)" @update:section="activeSection = $event" />

        <main class="flex-1 overflow-y-auto p-6">
          <AppSettingsOrganizationSection
            v-if="activeSection === 'organization'"
            :organization="organization"
            :organization-name="orgForm.name"
            :organization-logo-url="orgLogoUrl"
            :saving="orgSaving"
            :user-count="users.length"
            @close-settings="emit('update:modelValue', false)"
            @remove-logo="markOrgLogoForRemoval"
            @save-name="queueOrganizationSave"
            @select-logo="onOrgFileChange"
            @update:organization-name="orgForm.name = $event" />

          <AppSettingsProfileForm v-else-if="activeSection === 'profile'" mode="self" />

          <AppSettingsUsersSection v-else-if="activeSection === 'users'" />

          <AppSettingsTeamsSection v-else-if="activeSection === 'teams'" />

          <AppSettingsSecuritySection v-else-if="activeSection === 'security'" />

          <AppSettingsHelpSection v-else @open-release-notes="releaseNotesOpen = true" />
        </main>
      </div>

      <AppSettingsReleaseNotesDialog v-model="releaseNotesOpen" />
    </template>
  </UModal>
</template>
