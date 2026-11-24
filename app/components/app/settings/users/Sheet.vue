<script setup lang="ts">
// Someone in the organization, for a manager: their details, role and teams in a sheet, saved together when it closes
// with Kaydet. Without a userId it invites someone new instead, and the invitation goes to the e-mail given.
const props = defineProps<{ userId: string | null }>();

const open = defineModel<boolean>("open", { required: true });

const { me, activeUsers, teams, createUser, updateUser, addTeamMember, removeTeamMember, removeTeamSupervisor } = useWorkspace();
const { uploadUserAvatar, uploadAndSave, removeFromBucket, getPublicUrl } = useFileStorage();

const ROLES: { label: string; value: AppRole }[] = [
  { label: "Üye", value: "staff" },
  { label: "Admin", value: "manager" },
];

const saving = ref(false);
const removeOpen = ref(false);
const selectedTeams = ref<string[]>([]);
const selectedFile = ref<File | null>(null);
const removeAvatar = ref(false);
const avatarPreviewUrl = ref("");
const newPassword = ref("");

const form = reactive({ firstName: "", lastName: "", email: "", role: "staff" as AppRole, description: "", avatarPath: "" });

const user = computed(() => activeUsers.value.find((u) => u.auth_user_id === props.userId) ?? null);
const teamItems = computed(() => teams.value.filter((team) => !team.is_default));
const canRemove = computed(() => Boolean(props.userId) && props.userId !== me.value?.auth_user_id);
const canSubmit = computed(() => Boolean(form.firstName.trim() && form.lastName.trim() && form.email.trim()) && !saving.value);
const displayName = computed(() => `${form.firstName} ${form.lastName}`.trim());

const isInTeam = (team: WorkspaceTeam, userId?: string | null) => Boolean(userId) && [...team.members, ...team.supervisors].some((u) => u.auth_user_id === userId);

const clearAvatarPreview = () => {
  if (!avatarPreviewUrl.value) return;
  URL.revokeObjectURL(avatarPreviewUrl.value);
  avatarPreviewUrl.value = "";
};

const avatarSrc = computed(() => avatarPreviewUrl.value || (!removeAvatar.value && form.avatarPath ? getPublicUrl("user-avatars", form.avatarPath) : ""));

const onAvatarFileChange = (file: File) => {
  clearAvatarPreview();
  selectedFile.value = file;
  removeAvatar.value = false;
  avatarPreviewUrl.value = URL.createObjectURL(file);
};

const markAvatarForRemoval = () => {
  clearAvatarPreview();
  selectedFile.value = null;
  removeAvatar.value = true;
};

// Every opening starts from the person as they are now (or blank for an invitation)
const syncForm = () => {
  form.firstName = user.value?.first_name ?? "";
  form.lastName = user.value?.last_name ?? "";
  form.email = user.value?.email ?? "";
  form.role = (user.value?.role as AppRole | undefined) ?? "staff";
  form.description = user.value?.description ?? "";
  form.avatarPath = user.value?.avatar_path ?? "";
  selectedTeams.value = teamItems.value.filter((team) => isInTeam(team, props.userId)).map((team) => team.id);
  newPassword.value = "";
  selectedFile.value = null;
  removeAvatar.value = false;
  clearAvatarPreview();
};

watch(open, (isOpen) => {
  if (isOpen) syncForm();
});
onBeforeUnmount(clearAvatarPreview);

const toggleTeam = (teamId: string, checked: boolean | "indeterminate") => {
  selectedTeams.value = checked === true ? [...selectedTeams.value, teamId] : selectedTeams.value.filter((id) => id !== teamId);
};

const details = () => ({
  firstName: form.firstName.trim(),
  lastName: form.lastName.trim(),
  email: form.email.trim(),
  role: form.role,
  description: form.description.trim(),
});

const invite = async (orgId: string) => {
  const createdUserId = await createUser(details());
  if (selectedFile.value) {
    await uploadAndSave("user-avatars", uploadUserAvatar(orgId, createdUserId, selectedFile.value), (avatarPath) => updateUser(createdUserId, { ...details(), avatarPath }));
  }
  for (const teamId of selectedTeams.value) await addTeamMember(teamId, { userId: createdUserId });
  push.success("Davet maili gönderildi.");
};

const update = async (userId: string, orgId: string) => {
  const previousEmail = (user.value?.email ?? "").trim().toLowerCase();
  const oldAvatar = form.avatarPath;
  const saveProfile = (avatarPath: string) => updateUser(userId, { ...details(), avatarPath, newPassword: newPassword.value || undefined });

  let newAvatarPath = removeAvatar.value ? "" : form.avatarPath;
  if (selectedFile.value) newAvatarPath = await uploadAndSave("user-avatars", uploadUserAvatar(orgId, userId, selectedFile.value), saveProfile);
  else await saveProfile(newAvatarPath);
  if (oldAvatar && oldAvatar !== newAvatarPath) await removeFromBucket("user-avatars", [oldAvatar]);

  const before = new Set(teamItems.value.filter((team) => isInTeam(team, userId)).map((team) => team.id));
  const after = new Set(selectedTeams.value);
  for (const id of after) if (!before.has(id)) await addTeamMember(id, { userId });
  for (const id of before) {
    if (after.has(id)) continue;
    const team = teams.value.find((t) => t.id === id);
    if (team?.members.some((m) => m.auth_user_id === userId)) await removeTeamMember(id, userId);
    if (team?.supervisors.some((s) => s.auth_user_id === userId)) await removeTeamSupervisor(id, userId);
  }

  push.success(previousEmail !== form.email.trim().toLowerCase() ? "Yeni giriş linki güncel e-posta adresine gönderildi." : "Kullanıcı kaydedildi.");
};

const save = async () => {
  const orgId = user.value?.org_id || me.value?.org_id;
  if (!canSubmit.value || !orgId) return;
  saving.value = true;
  try {
    if (newPassword.value && newPassword.value.length < 8) throw new Error("Şifre en az 8 karakter olmalı.");
    if (props.userId) await update(props.userId, orgId);
    else await invite(orgId);
    open.value = false;
  } catch (error) {
    pushError(error);
  } finally {
    saving.value = false;
  }
};
</script>

<template>
  <AppSettingsSharedSheet v-model:open="open" :title="userId ? displayName : 'Kullanıcı ekle'" :description="userId ? user?.email : 'Davet e-postası bu adrese gider.'">
    <template #media>
      <UiImageUploadField small :preview-url="avatarSrc" select-label="Fotoğraf seç" remove-label="Fotoğrafı kaldır" @select="onAvatarFileChange" @remove="markAvatarForRemoval">
        <template #preview>
          <UiAvatar :src="avatarSrc" :name="displayName" size="xl" class="size-13" />
        </template>
      </UiImageUploadField>
    </template>

    <form id="user-form" @submit.prevent="save">
      <AppSettingsSharedGroup>
        <AppSettingsSharedRow as="label" label="Ad">
          <input v-model="form.firstName" class="settings-field" required />
        </AppSettingsSharedRow>
        <AppSettingsSharedRow as="label" label="Soyad">
          <input v-model="form.lastName" class="settings-field" required />
        </AppSettingsSharedRow>
        <AppSettingsSharedRow as="label" label="E-posta">
          <input v-model="form.email" type="email" class="settings-field" required />
        </AppSettingsSharedRow>
        <AppSettingsSharedRow as="label" label="İş tanımı">
          <input v-model="form.description" class="settings-field" placeholder="Örn. Muhasebe Uzmanı" />
        </AppSettingsSharedRow>
      </AppSettingsSharedGroup>

      <AppSettingsSharedGroup footer="Admin; kullanıcıları, takımları ve faturalamayı yönetebilir.">
        <AppSettingsSharedRow label="Rol">
          <AppSettingsSharedPopup v-model="form.role" :items="ROLES" label="Rol" />
        </AppSettingsSharedRow>
      </AppSettingsSharedGroup>

      <AppSettingsSharedGroup v-if="teamItems.length" title="Takımlar">
        <AppSettingsSharedRow v-for="team in teamItems" :key="team.id" as="label" :label="team.name" size="compact">
          <template #icon>
            <UCheckbox
              :model-value="selectedTeams.includes(team.id)"
              :ui="{
                base: 'size-3.5 rounded-[0.25rem] bg-white ring-0 shadow-[0_0_0_0.5px_rgb(0_0_0/0.28),0_0.5px_1px_rgb(0_0_0/0.1)]',
                indicator: 'bg-blue-500',
                icon: 'size-2.5',
              }"
              @update:model-value="toggleTeam(team.id, $event)" />
          </template>
        </AppSettingsSharedRow>
      </AppSettingsSharedGroup>

      <AppSettingsSharedGroup v-if="userId" title="Şifre" footer="Boş bırakırsan şifre değişmez.">
        <AppSettingsSharedRow as="label" label="Yeni şifre">
          <input v-model="newPassword" type="password" autocomplete="new-password" class="settings-field" placeholder="En az 8 karakter" />
        </AppSettingsSharedRow>
      </AppSettingsSharedGroup>
    </form>

    <template #leading>
      <button v-if="canRemove" type="button" class="push-button text-red-600" @click="removeOpen = true">Organizasyondan çıkar…</button>
    </template>
    <template #actions>
      <button type="button" class="push-button" @click="open = false">Vazgeç</button>
      <button type="submit" form="user-form" class="push-button push-button-default" :disabled="!canSubmit">{{ userId ? "Kaydet" : "Davet et" }}</button>
    </template>

    <AppSettingsUsersRemoveSheet v-if="userId" v-model:open="removeOpen" :user-id="userId" @removed="open = false" />
  </AppSettingsSharedSheet>
</template>
