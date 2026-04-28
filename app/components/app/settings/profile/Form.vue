<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    mode: AppProfileMode;
    orgId?: string;
    userId?: string | null;
    users?: WorkspaceUser[];
  }>(),
  {
    orgId: undefined,
    userId: null,
    users: () => [],
  },
);

const emit = defineEmits<{
  (e: "back"): void;
}>();

const { me, teams, updateMe, createUser, updateUser, addTeamMember, removeTeamMember, removeTeamSupervisor } = useWorkspace();
const { uploadUserAvatar, removeFromBucket, getPublicUrl } = useFileStorage();

const saving = ref(false);
const selectedTeamIds = ref<string[]>([]);
const teamSelection = ref("");
const teamSavingKey = ref("");
const selectedFile = ref<File | null>(null);
const removeAvatar = ref(false);
const avatarPreviewUrl = ref("");
const initialAvatarPath = ref("");
const newPassword = ref("");

const form = reactive({
  firstName: "",
  lastName: "",
  email: "",
  role: "staff" as AppRole,
  description: "",
  avatarPath: "",
});

const selectedUser = computed(() => props.users.find((user) => user.auth_user_id === props.userId) ?? null);
const targetUserId = computed(() => (props.mode === "self" ? me.value?.auth_user_id : props.userId));

const clearAvatarPreview = () => {
  if (!avatarPreviewUrl.value) return;
  URL.revokeObjectURL(avatarPreviewUrl.value);
  avatarPreviewUrl.value = "";
};

const resetTransient = () => {
  newPassword.value = "";
  selectedTeamIds.value = [];
  selectedFile.value = null;
  removeAvatar.value = false;
  clearAvatarPreview();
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

onBeforeUnmount(clearAvatarPreview);

const syncForm = () => {
  if (props.mode === "create") {
    form.firstName = "";
    form.lastName = "";
    form.email = "";
    form.role = "staff";
    form.description = "";
    form.avatarPath = "";
    initialAvatarPath.value = "";
    resetTransient();
    return;
  }

  const user = props.mode === "self" ? me.value : selectedUser.value;
  form.firstName = user?.first_name ?? "";
  form.lastName = user?.last_name ?? "";
  form.email = user?.email ?? "";
  form.role = (user?.role as AppRole | undefined) ?? "staff";
  form.description = user?.description ?? "";
  form.avatarPath = user?.avatar_path ?? "";
  initialAvatarPath.value = form.avatarPath;
  resetTransient();
};

watch(() => [props.mode, props.userId, selectedUser.value?.auth_user_id, me.value?.auth_user_id] as const, syncForm, { immediate: true });

const canSubmit = computed(() => Boolean((props.mode !== "edit" || props.userId) && form.firstName.trim() && form.lastName.trim() && form.email.trim()));

const submitLabel = computed(() => (props.mode === "create" ? "Kullanıcı ekle" : "Kaydet"));

const hasTeamUser = (team: WorkspaceTeam, userId?: string | null) =>
  Boolean(userId) && (team.members.some((member) => member.auth_user_id === userId) || team.supervisors.some((supervisor) => supervisor.auth_user_id === userId));

const selectedUserTeams = computed(() => {
  if (props.mode !== "edit" || !props.userId) return [];
  return teams.value.filter((team) => !team.is_default && hasTeamUser(team, props.userId));
});

const selfTeams = computed(() => {
  if (props.mode !== "self" || !me.value?.auth_user_id) return [];
  return teams.value.filter((team) => !team.is_default && hasTeamUser(team, me.value?.auth_user_id));
});

const createUserTeams = computed(() => {
  if (props.mode !== "create") return [];
  const ids = new Set(selectedTeamIds.value);
  return teams.value.filter((team) => ids.has(team.id));
});

const visibleTeams = computed(() => {
  if (props.mode === "create") return createUserTeams.value;
  if (props.mode === "edit") return selectedUserTeams.value;
  return selfTeams.value;
});

const availableTeams = computed(() => {
  if (props.mode === "self") return [];
  if (props.mode === "edit" && !props.userId) return [];

  const ids = new Set(visibleTeams.value.map((team) => team.id));
  return teams.value.filter((team) => !ids.has(team.id) && !team.is_default);
});

const addSelectedUserToTeam = async () => {
  if (!teamSelection.value) return;

  if (props.mode === "create") {
    selectedTeamIds.value = [...selectedTeamIds.value, teamSelection.value];
    teamSelection.value = "";
    return;
  }

  if (props.mode !== "edit" || !props.userId) return;

  teamSavingKey.value = `${teamSelection.value}:${props.userId}:add`;

  try {
    await addTeamMember(teamSelection.value, { userId: props.userId });
    teamSelection.value = "";
  } catch (error: any) {
    push.error(error?.data?.statusMessage || error?.data?.message || error?.statusMessage || error?.message || "Bir hata oluştu.");
  } finally {
    teamSavingKey.value = "";
  }
};

const removeSelectedUserFromTeam = async (teamId: string) => {
  if (props.mode === "create") {
    selectedTeamIds.value = selectedTeamIds.value.filter((id) => id !== teamId);
    return;
  }

  if (props.mode !== "edit" || !props.userId) return;

  teamSavingKey.value = `${teamId}:${props.userId}:remove`;

  try {
    const team = teams.value.find((item) => item.id === teamId);
    if (team?.members.some((member) => member.auth_user_id === props.userId)) {
      await removeTeamMember(teamId, props.userId);
    }

    if (team?.supervisors.some((supervisor) => supervisor.auth_user_id === props.userId)) {
      await removeTeamSupervisor(teamId, props.userId);
    }
  } catch (error: any) {
    push.error(error?.data?.statusMessage || error?.data?.message || error?.statusMessage || error?.message || "Bir hata oluştu.");
  } finally {
    teamSavingKey.value = "";
  }
};

const save = async () => {
  if (saving.value) return;
  saving.value = true;

  try {
    if (newPassword.value && newPassword.value.length < 8) throw new Error("Şifre en az 8 karakter olmalı.");

    let newAvatarPath = form.avatarPath;
    const oldAvatar = initialAvatarPath.value;
    const targetOrgId = props.orgId || selectedUser.value?.org_id || me.value?.org_id;

    if (props.mode === "create") {
      const createdUserId = await createUser({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        description: form.description.trim(),
        role: form.role,
      });

      if (selectedFile.value && createdUserId && targetOrgId) {
        const createdAvatarPath = await uploadUserAvatar(targetOrgId, createdUserId, selectedFile.value);

        await updateUser(createdUserId, {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          email: form.email.trim(),
          role: form.role,
          description: form.description.trim(),
          avatarPath: createdAvatarPath,
        });
      }

      for (const teamId of selectedTeamIds.value) {
        await addTeamMember(teamId, { userId: createdUserId });
      }

      push.success("Davet maili gönderildi.");
      emit("back");
      return;
    }

    if (selectedFile.value && targetUserId.value && targetOrgId) {
      newAvatarPath = await uploadUserAvatar(targetOrgId, targetUserId.value, selectedFile.value);
    }

    if (removeAvatar.value) newAvatarPath = "";

    if (props.mode === "self") {
      await updateMe({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        description: form.description.trim(),
        avatarPath: newAvatarPath,
      });

      if (oldAvatar && oldAvatar !== newAvatarPath) await removeFromBucket("user-avatars", [oldAvatar]);

      syncForm();
      push.success("Profil kaydedildi.");
      return;
    }

    if (!props.userId) return;

    const previousEmail = (selectedUser.value?.email || "").trim().toLowerCase();
    const nextEmail = form.email.trim().toLowerCase();

    await updateUser(props.userId, {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      role: form.role,
      description: form.description.trim(),
      avatarPath: newAvatarPath,
      newPassword: newPassword.value || undefined,
    });

    if (oldAvatar && oldAvatar !== newAvatarPath) await removeFromBucket("user-avatars", [oldAvatar]);

    push.success(previousEmail !== nextEmail ? "Yeni giriş linki güncel e-posta adresine gönderildi." : "Kullanıcı kaydedildi.");
    emit("back");
  } catch (error: any) {
    push.error(error?.data?.statusMessage || error?.data?.message || error?.statusMessage || error?.message || "Bir hata oluştu.");
  } finally {
    saving.value = false;
  }
};
</script>

<template>
  <section class="space-y-6">
    <header class="flex items-center justify-between">
      <p v-if="mode === 'self'" class="text-base font-medium">Profil</p>
      <button
        v-else
        type="button"
        class="flex cursor-pointer items-center gap-2 rounded-xl px-2 py-1.5 text-black/55 transition hover:bg-black/5 hover:text-black"
        @click="emit('back')">
        <UIcon name="i-akar-icons-arrow-left" class="size-4" />
        Kullanıcılar
      </button>
    </header>

    <div class="flex flex-col items-center">
      <UiImageUploadField
        :preview-url="avatarSrc"
        preview-alt="Avatar"
        select-label="Avatar seç"
        remove-label="Avatarı kaldır"
        @select="onAvatarFileChange"
        @remove="markAvatarForRemoval">
        <template #preview>
          <UiAvatar :src="avatarSrc" :name="`${form.firstName} ${form.lastName}`" size="3xl" class="size-25 shadow-xl" />
        </template>
      </UiImageUploadField>
    </div>

    <div class="space-y-4">
      <div class="flex gap-4">
        <label class="flex flex-1 flex-col space-y-1 rounded-lg border border-black/15 p-2.5">
          <span class="text-black/40">Ad</span>
          <input v-model="form.firstName" class="w-full outline-none" />
        </label>

        <label class="flex flex-1 flex-col space-y-1 rounded-lg border border-black/15 p-2.5">
          <span class="text-black/40">Soyad</span>
          <input v-model="form.lastName" class="w-full outline-none" />
        </label>
      </div>

      <label class="flex flex-col space-y-1 rounded-lg border border-black/15 p-2.5">
        <span class="text-black/40">E-posta</span>
        <input v-model="form.email" type="email" :readonly="mode === 'self'" :disabled="mode === 'self'" class="w-full outline-none" />
      </label>

      <label v-if="mode !== 'self'" class="flex flex-col space-y-1 rounded-lg border border-black/15 p-2.5">
        <span class="text-black/40">Rol</span>
        <USelect
          v-model="form.role"
          :items="[
            { label: 'Üye', value: 'staff' },
            { label: 'Admin', value: 'manager' },
          ]"
          variant="none"
          :ui="{ base: 'p-0 rounded-none', item: '' }"
          class="w-full" />
      </label>

      <label class="flex flex-col space-y-1 rounded-lg border border-black/15 p-2.5">
        <span class="text-black/40">İş Tanımı</span>
        <input v-model="form.description" class="w-full outline-none" />
      </label>

      <label v-if="mode === 'edit'" class="flex flex-col space-y-1 rounded-lg border border-black/15 p-2.5">
        <span class="text-black/40">Şifre güncelle</span>
        <input v-model="newPassword" type="password" autocomplete="new-password" placeholder="Yeni şifre" class="w-full outline-none" />
      </label>

      <div class="flex flex-col space-y-3 rounded-lg border border-black/15 p-2.5">
        <label class="text-black/40"> Takım </label>

        <div v-if="visibleTeams.length" class="flex flex-wrap gap-2">
          <div v-for="team in visibleTeams" :key="team.id" class="inline-flex items-center gap-2 rounded-full bg-black/5 px-2.5 py-1">
            <span>{{ team.name }}</span>
            <span class="text-black/45">{{ team.members.length }} üye</span>
            <button
              v-if="mode !== 'self' && !team.is_default"
              type="button"
              class="text-black/40 transition hover:text-red-600"
              :disabled="mode === 'edit' && teamSavingKey === `${team.id}:${userId}:remove`"
              @click="removeSelectedUserFromTeam(team.id)">
              <UIcon name="i-akar-icons-cross" class="size-3" />
            </button>
          </div>
        </div>

        <p v-else class="text-black/45">Henüz takımı yok.</p>

        <div v-if="mode !== 'self' && availableTeams.length" class="flex items-center gap-2">
          <select v-model="teamSelection" class="min-w-0 flex-1 rounded-lg border border-black/10 bg-white px-3 py-2 outline-none">
            <option value="">Takım seç</option>
            <option v-for="team in availableTeams" :key="team.id" :value="team.id">{{ team.name }}</option>
          </select>

          <button
            type="button"
            class="rounded-lg border border-black/10 px-3 py-2 disabled:opacity-50"
            :disabled="!teamSelection || (mode === 'edit' && teamSavingKey === `${teamSelection}:${userId}:add`)"
            @click="addSelectedUserToTeam">
            Takıma ekle
          </button>
        </div>
      </div>
    </div>

    <div class="flex items-center justify-between">
      <p class="text-left text-xs text-black/30">
        Kullanıcı bilgileri sistem genelinde <br />
        ticket ve mesajlarda görünür.
      </p>

      <button class="button bg-blue-500 px-3.5" :disabled="saving || !canSubmit" @click="save">
        <span class="btn-label" :class="{ loading: saving }">{{ submitLabel }}</span>
        <UiSpinner class="btn-loader size-4" :class="{ loading: saving }" />
      </button>
    </div>
  </section>
</template>
