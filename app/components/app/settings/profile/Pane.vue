<script setup lang="ts">
// Profil, laid out as macOS 27's Apple Account pane: the photo and name on top, the details below. Changes save as they
// are made (HIG: settings take effect at once), the name a moment after the last key as Organizasyon's does; a name
// left empty goes back to what it was. E-posta and teams are a manager's to change. Güvenlik lives here too.
const { me, teams, updateMe } = useWorkspace();
const { uploadUserAvatar, uploadAndSave, removeFromBucket, getPublicUrl } = useFileStorage();
const { signOut, signOutEverywhere } = useAuth();
const { confirm } = useConfirm();

const form = reactive({ firstName: "", lastName: "", description: "" });
const passwordOpen = ref(false);
let saveTimer: ReturnType<typeof setTimeout> | undefined;

const sync = () => {
  form.firstName = me.value?.first_name ?? "";
  form.lastName = me.value?.last_name ?? "";
  form.description = me.value?.description ?? "";
};
watch(() => me.value?.auth_user_id, sync, { immediate: true });

const myTeams = computed(() => {
  const id = me.value?.auth_user_id;
  return teams.value
    .filter((team) => !team.is_default && [...team.members, ...team.supervisors].some((user) => user.auth_user_id === id))
    .map((team) => team.name)
    .join(", ");
});

// A photo just picked shows at once, from the file itself: uploading and saving it takes a moment, and so does loading
// the stored copy. It gives way to the stored copy once that has loaded, or to the old photo if saving fails.
const preview = ref("");
const avatarUrl = computed(() => preview.value || getPublicUrl("user-avatars", me.value?.avatar_path));

const setPreview = (url: string) => {
  if (preview.value) URL.revokeObjectURL(preview.value);
  preview.value = url;
};

// Saves run one after another, each with the form and the photo as they are when it runs: a name typed while a new
// photo uploads can't put the old photo back
let saving: Promise<unknown> = Promise.resolve();
const save = (avatarPath?: string) => {
  const run = saving.then(() =>
    updateMe({ firstName: form.firstName.trim(), lastName: form.lastName.trim(), description: form.description.trim(), avatarPath: avatarPath ?? me.value?.avatar_path ?? "" }),
  );
  saving = run.catch(() => {});
  return run;
};

const queueSave = () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const changed =
      form.firstName.trim() !== (me.value?.first_name ?? "") || form.lastName.trim() !== (me.value?.last_name ?? "") || form.description.trim() !== (me.value?.description ?? "");
    if (!changed || !form.firstName.trim() || !form.lastName.trim()) return;
    save().catch((error) => {
      pushError(error);
      sync();
    });
  }, 450);
};

const restoreEmpty = () => {
  if (!form.firstName.trim()) form.firstName = me.value?.first_name ?? "";
  if (!form.lastName.trim()) form.lastName = me.value?.last_name ?? "";
};

// A new photo saves at once; the one it replaces is removed only once the new one is in place. A photo picked again
// before the first is saved takes over the preview, and the first no longer clears it.
const changeAvatar = async (file: File | null) => {
  const user = me.value;
  if (!user?.org_id || !user.auth_user_id) return;
  const previous = user.avatar_path;
  const shown = file ? URL.createObjectURL(file) : "";
  if (shown) setPreview(shown);
  try {
    if (file) {
      const path = await uploadAndSave("user-avatars", uploadUserAvatar(user.org_id, user.auth_user_id, file), save);
      const stored = new Image();
      stored.src = getPublicUrl("user-avatars", path);
      await stored.decode().catch(() => {});
    } else await save("");
    if (previous) await removeFromBucket("user-avatars", [previous]);
  } catch (error) {
    pushError(error);
  } finally {
    if (shown && preview.value === shown) setPreview("");
  }
};

const confirmSignOut = async () => {
  if (await confirm({ title: "Arty'den çıkış yapılsın mı?", description: "Bu cihazda yeniden giriş yapman gerekecek.", confirmText: "Çıkış yap" })) await signOut();
};

const confirmSignOutEverywhere = async () => {
  const confirmed = await confirm({
    title: "Tüm cihazlarda oturum kapatılsın mı?",
    description: "Bu cihaz dahil, hesabının açık olduğu her yerden çıkış yapılır. Tekrar giriş yapman gerekecek.",
    confirmText: "Oturumları kapat",
    tone: "danger",
  });
  if (!confirmed) return;
  const result = await signOutEverywhere();
  if (!result.ok) push.error(result.message || "Bir hata oluştu.");
};

onBeforeUnmount(() => {
  clearTimeout(saveTimer);
  setPreview("");
});
</script>

<template>
  <AppSettingsSharedPane>
    <AppSettingsSharedHero :title="personName(me)" :description="me?.email">
      <template #media>
        <UiImageUploadField :preview-url="avatarUrl" select-label="Fotoğraf seç" remove-label="Fotoğrafı kaldır" @select="changeAvatar" @remove="changeAvatar(null)">
          <template #preview>
            <UiAvatar :user="me" :src="preview || null" size="3xl" class="size-24" />
          </template>
        </UiImageUploadField>
      </template>
    </AppSettingsSharedHero>

    <AppSettingsSharedGroup class="mb-8">
      <AppSettingsSharedRow as="label" label="Ad">
        <input v-model="form.firstName" class="settings-field" autocomplete="given-name" @input="queueSave" @blur="restoreEmpty" />
      </AppSettingsSharedRow>
      <AppSettingsSharedRow as="label" label="Soyad">
        <input v-model="form.lastName" class="settings-field" autocomplete="family-name" @input="queueSave" @blur="restoreEmpty" />
      </AppSettingsSharedRow>
      <AppSettingsSharedRow as="label" label="İş tanımı">
        <input v-model="form.description" class="settings-field" placeholder="Örn. Muhasebe Uzmanı" autocomplete="organization-title" @input="queueSave" />
      </AppSettingsSharedRow>
    </AppSettingsSharedGroup>

    <AppSettingsSharedGroup footer="E-posta adresini ve takımlarını yöneticin değiştirebilir.">
      <AppSettingsSharedRow label="E-posta">
        <span class="truncate text-black/50">{{ me?.email }}</span>
      </AppSettingsSharedRow>
      <AppSettingsSharedRow label="Takımlar">
        <span class="truncate text-black/50">{{ myTeams || "Yok" }}</span>
      </AppSettingsSharedRow>
    </AppSettingsSharedGroup>

    <AppSettingsSharedGroup title="Güvenlik">
      <AppSettingsSharedRow label="Şifre">
        <button type="button" class="push-button" @click="passwordOpen = true">Değiştir…</button>
      </AppSettingsSharedRow>
      <AppSettingsSharedRow label="Tüm cihazlardan çıkış" description="Bu cihaz dahil, her yerden">
        <button type="button" class="push-button" @click="confirmSignOutEverywhere">Oturumları kapat…</button>
      </AppSettingsSharedRow>
    </AppSettingsSharedGroup>

    <div class="mt-5.5 flex">
      <button type="button" class="push-button" @click="confirmSignOut">Çıkış yap…</button>
    </div>

    <AppSettingsSecurityPasswordSheet v-model:open="passwordOpen" />
  </AppSettingsSharedPane>
</template>
