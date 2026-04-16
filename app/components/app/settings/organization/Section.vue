<script setup lang="ts">
import AppSettingsDeleteOrganizationDialog from "./DeleteDialog.vue";
import AppSettingsOrganizationDangerZone from "./DangerZone.vue";
import AppSettingsOrganizationOverviewCard from "./OverviewCard.vue";
import AppSettingsOrganizationUpgradeCard from "./UpgradeCard.vue";

const emit = defineEmits<{
  (e: "close-settings"): void;
}>();

const { getPublicUrl, uploadOrgLogo, removeFromBucket } = useFileStorage();
const { organization, users, updateOrganization } = useWorkspace();

const saving = ref(false);
const saveQueued = ref(false);
let nameDebounceTimer: ReturnType<typeof setTimeout> | null = null;

const selectedFile = ref<File | null>(null);
const previewUrl = ref("");
const removeLogo = ref(false);
const form = reactive({ name: "", logoPath: "" });
const initialLogoPath = ref("");
const deleteOpen = ref(false);

const resetTransient = () => {
  selectedFile.value = null;
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value);
  previewUrl.value = "";
  removeLogo.value = false;
};

const syncForm = () => {
  if (!organization.value) return;
  form.name = organization.value.name ?? "";
  form.logoPath = organization.value.logo_path ?? "";
  initialLogoPath.value = form.logoPath;
  resetTransient();
};

watch(() => organization.value?.id, syncForm, { immediate: true });

const logoUrl = computed(() => previewUrl.value || (!removeLogo.value && form.logoPath ? getPublicUrl("org-logos", form.logoPath) : ""));

const queueSave = () => {
  if (!organization.value) return;
  if (nameDebounceTimer) clearTimeout(nameDebounceTimer);
  nameDebounceTimer = setTimeout(() => {
    const name = form.name.trim();
    if (!organization.value || !name || name === (organization.value.name ?? "")) return;
    void save();
  }, 450);
};

const onFileChange = (file: File) => {
  selectedFile.value = file;
  removeLogo.value = false;
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value);
  previewUrl.value = URL.createObjectURL(file);
  void save();
};

const markLogoForRemoval = () => {
  selectedFile.value = null;
  previewUrl.value = "";
  removeLogo.value = true;
  void save();
};

const save = async () => {
  const nextName = form.name.trim();
  if (!organization.value?.id || !nextName) return;

  if (saving.value) {
    saveQueued.value = true;
    return;
  }

  saving.value = true;
  const prevName = organization.value.name ?? "";
  const prevLogoPath = organization.value.logo_path ?? "";

  try {
    const oldLogoPath = initialLogoPath.value;
    let newLogoPath = form.logoPath;

    if (selectedFile.value) newLogoPath = await uploadOrgLogo(organization.value.id, selectedFile.value, true);
    if (removeLogo.value) newLogoPath = "";

    organization.value = { ...organization.value, name: nextName, logo_path: newLogoPath || null };
    await updateOrganization({ name: nextName, logoPath: newLogoPath });

    if (oldLogoPath && oldLogoPath !== newLogoPath) await removeFromBucket("org-logos", [oldLogoPath]);

    initialLogoPath.value = newLogoPath;
    form.logoPath = newLogoPath;
    resetTransient();
  } catch (error: any) {
    organization.value = { ...organization.value, name: prevName, logo_path: prevLogoPath || null };
    push.error(error?.data?.statusMessage || error?.data?.message || error?.statusMessage || error?.message || "Bir hata oluştu.");
  } finally {
    saving.value = false;
    if (saveQueued.value) {
      saveQueued.value = false;
      void save();
    }
  }
};

onBeforeUnmount(() => {
  if (nameDebounceTimer) clearTimeout(nameDebounceTimer);
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value);
});
</script>

<template>
  <section class="space-y-6">
    <header class="flex items-center justify-between">
      <p class="text-base font-medium">Hesap Bilgileri</p>
      <UiSpinner v-if="saving" class="size-4 text-black/40" />
    </header>

    <div class="flex flex-col items-center gap-4 pt-2">
      <UiImageUploadField :preview-url="logoUrl" preview-alt="Logo" select-label="Logo seç" remove-label="Logoyu kaldır" @remove="markLogoForRemoval" @select="onFileChange">
        <template #preview>
          <UiAvatar :src="logoUrl" :alt="form.name || organization?.name" size="3xl" class="size-30 shadow-xl" />
        </template>
      </UiImageUploadField>

      <label class="flex w-full flex-col gap-1 rounded-lg border border-black/15 p-2.5">
        <span class="text-black/30">Organizasyon adı</span>
        <input
          :value="form.name"
          placeholder="Organizasyon adı"
          class="w-full font-medium outline-none"
          @input="
            form.name = ($event.target as HTMLInputElement).value;
            queueSave();
          " />
      </label>

      <section class="w-full space-y-4">
        <AppSettingsOrganizationOverviewCard :user-count="users.length" />
        <AppSettingsOrganizationUpgradeCard />
        <AppSettingsOrganizationDangerZone @delete="deleteOpen = true" />
      </section>
    </div>

    <AppSettingsDeleteOrganizationDialog
      :model-value="deleteOpen"
      :organization-name="form.name || organization?.name || ''"
      @deleted="emit('close-settings')"
      @update:model-value="deleteOpen = $event" />
  </section>
</template>
