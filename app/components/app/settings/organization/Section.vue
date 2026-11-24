<script setup lang="ts">
// The organization's name and logo, saved as they change (the name a moment after the last key), then the way into its
// other panes, each with where it stands.
const { getPublicUrl, uploadOrgLogo, uploadAndSave, removeFromBucket } = useFileStorage();
const { organization, activeUsers, teams, subscribed, updateOrganization } = useWorkspace();
const navigation = inject(SETTINGS_NAVIGATION)!;

const panes = computed(() =>
  [
    { key: "users" as const, value: activeUsers.value.length },
    { key: "teams" as const, value: teams.value.length },
    { key: "billing" as const, value: subscribed.value ? "Pro" : "Free" },
    { key: "integrations" as const, value: organization.value?.inbound_email_token ? "Açık" : "Kapalı" },
  ].map((row) => ({ ...row, pane: settingsPane(row.key) })),
);

const saving = ref(false);
const saveQueued = ref(false);
let nameDebounceTimer: ReturnType<typeof setTimeout> | null = null;

const selectedFile = ref<File | null>(null);
const previewUrl = ref("");
const removeLogo = ref(false);
const form = reactive({ name: "", logoPath: "" });
const initialLogoPath = ref("");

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
  const orgId = organization.value.id;

  try {
    const oldLogoPath = initialLogoPath.value;
    const saveOrganization = (logoPath: string) => {
      organization.value = { ...organization.value, name: nextName, logo_path: logoPath || null };
      return updateOrganization({ name: nextName, logoPath });
    };

    let newLogoPath = removeLogo.value ? "" : form.logoPath;
    if (selectedFile.value) newLogoPath = await uploadAndSave("org-logos", uploadOrgLogo(orgId, selectedFile.value, true), saveOrganization);
    else await saveOrganization(newLogoPath);

    if (oldLogoPath && oldLogoPath !== newLogoPath) await removeFromBucket("org-logos", [oldLogoPath]);

    initialLogoPath.value = newLogoPath;
    form.logoPath = newLogoPath;
    resetTransient();
  } catch (error) {
    organization.value = { ...organization.value, name: prevName, logo_path: prevLogoPath || null };
    pushError(error);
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
  <AppSettingsSharedPane>
    <AppSettingsSharedHero :title="organization?.name ?? ''" :description="`${activeUsers.length} kullanıcı`">
      <template #media>
        <UiImageUploadField :preview-url="logoUrl" select-label="Logo seç" remove-label="Logoyu kaldır" @select="onFileChange" @remove="markLogoForRemoval">
          <template #preview>
            <UiAvatar
              :src="logoUrl"
              :name="form.name || organization?.name"
              size="3xl"
              class="size-24 squircle-[1.40625rem]! *:[corner-shape:inherit] after:[corner-shape:inherit]" />
          </template>
        </UiImageUploadField>
      </template>
    </AppSettingsSharedHero>

    <AppSettingsSharedGroup>
      <AppSettingsSharedRow as="label" label="Organizasyon adı">
        <input v-model="form.name" class="settings-field" autocomplete="organization" @input="queueSave" />
      </AppSettingsSharedRow>
    </AppSettingsSharedGroup>

    <AppSettingsSharedGroup>
      <AppSettingsSharedRow v-for="row in panes" :key="row.key" as="button" accessory="chevron" :label="row.pane.label" @click="navigation.go(row.key)">
        <template #icon>
          <AppSettingsSharedTile :icon="row.pane.icon!" :color="row.pane.color!" />
        </template>
        <span class="text-black/50">{{ row.value }}</span>
      </AppSettingsSharedRow>
    </AppSettingsSharedGroup>
  </AppSettingsSharedPane>
</template>
