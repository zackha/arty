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

const { me, teams, updateMe, createUser, updateUser, deactivateUser, addTeamMember, removeTeamMember, removeTeamSupervisor } = useWorkspace();
const { uploadUserAvatar, removeFromBucket, getPublicUrl } = useFileStorage();

const saving = ref(false);
const selectedTeams = ref<{ label: string; id: string }[]>([]);
const selectedFile = ref<File | null>(null);
const removeAvatar = ref(false);
const avatarPreviewUrl = ref("");
const initialAvatarPath = ref("");
const newPassword = ref("");
const deactivation = reactive({
  loaded: false,
  loading: false,
  error: false,
  submitting: false,
  activeTicketCount: 0,
  reassignTo: "",
});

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
  selectedTeams.value = [];
  selectedFile.value = null;
  removeAvatar.value = false;
  clearAvatarPreview();
  deactivation.loaded = false;
  deactivation.loading = false;
  deactivation.error = false;
  deactivation.submitting = false;
  deactivation.activeTicketCount = 0;
  deactivation.reassignTo = "";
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

const hasTeamUser = (team: WorkspaceTeam, userId?: string | null) =>
  Boolean(userId) && (team.members.some((member) => member.auth_user_id === userId) || team.supervisors.some((supervisor) => supervisor.auth_user_id === userId));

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

  if (props.mode === "edit" && props.userId) {
    selectedTeams.value = teams.value.filter((t) => !t.is_default && hasTeamUser(t, props.userId)).map((t) => ({ label: t.name, id: t.id }));
  } else if (props.mode === "self" && me.value?.auth_user_id) {
    selectedTeams.value = teams.value.filter((t) => !t.is_default && hasTeamUser(t, me.value?.auth_user_id)).map((t) => ({ label: t.name, id: t.id }));
  }
};

watch([() => props.mode, () => props.userId, () => selectedUser.value?.auth_user_id, () => me.value?.auth_user_id], syncForm, { immediate: true });

const canSubmit = computed(() => Boolean((props.mode !== "edit" || props.userId) && form.firstName.trim() && form.lastName.trim() && form.email.trim()));

const teamItems = computed(() => teams.value.filter((t) => !t.is_default).map((t) => ({ label: t.name, id: t.id })));
const replacementUsers = computed(() => props.users.filter((user) => user.auth_user_id !== props.userId));

const canDeactivate = computed(() => props.mode === "edit" && Boolean(props.userId) && props.userId !== me.value?.auth_user_id);

const loadDeactivation = async () => {
  if (!canDeactivate.value || !props.userId || deactivation.loading || deactivation.loaded) return;
  deactivation.loading = true;
  deactivation.error = false;
  try {
    const result = await $fetch<{ activeTicketCount: number }>(`/api/org/users/${props.userId}/deactivate`);
    deactivation.activeTicketCount = result.activeTicketCount;
    deactivation.loaded = true;
  } catch (error: any) {
    deactivation.error = true;
    push.error(error?.data?.statusMessage || error?.message || "Kullanıcı bilgileri yüklenemedi.");
  } finally {
    deactivation.loading = false;
  }
};

watch(
  canDeactivate,
  (enabled) => {
    if (enabled) void loadDeactivation();
  },
  { immediate: true },
);

const removeFromOrganization = async () => {
  if (!canDeactivate.value || !props.userId || deactivation.submitting) return;
  if (deactivation.activeTicketCount && !deactivation.reassignTo) {
    push.error("Aktif ticket'lar için yeni bir kullanıcı seçin.");
    return;
  }
  if (!confirm("Bu kullanıcıyı organizasyondan çıkarmak istiyor musun? Geçmiş ticket ve mesajları korunur.")) return;

  deactivation.submitting = true;
  try {
    await deactivateUser(props.userId, deactivation.reassignTo || undefined);
    push.success("Kullanıcı organizasyondan çıkarıldı.");
    emit("back");
  } catch (error: any) {
    push.error(error?.data?.statusMessage || error?.data?.message || error?.message || "Kullanıcı çıkarılamadı.");
  } finally {
    deactivation.submitting = false;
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

      for (const team of selectedTeams.value) {
        await addTeamMember(team.id, { userId: createdUserId });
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

    const originalIds = new Set(teams.value.filter((t) => !t.is_default && hasTeamUser(t, props.userId)).map((t) => t.id));
    const currentIds = new Set(selectedTeams.value.map((t) => t.id));

    for (const id of currentIds) {
      if (!originalIds.has(id)) await addTeamMember(id, { userId: props.userId });
    }
    for (const id of originalIds) {
      if (!currentIds.has(id)) {
        const team = teams.value.find((t) => t.id === id);
        if (team?.members.some((m) => m.auth_user_id === props.userId)) await removeTeamMember(id, props.userId);
        if (team?.supervisors.some((s) => s.auth_user_id === props.userId)) await removeTeamSupervisor(id, props.userId);
      }
    }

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

      <div class="flex flex-col space-y-1 rounded-lg border border-black/15 p-2.5">
        <span class="text-black/40">Takım</span>

        <UInputMenu
          v-model="selectedTeams"
          :items="teamItems"
          by="id"
          multiple
          :disabled="saving || mode === 'self'"
          placeholder="Takım seç..."
          variant="none"
          :ui="{ base: 'p-0 rounded-none shadow-none' }"
          class="w-full" />
      </div>

      <div v-if="canDeactivate" class="space-y-3 border-t border-black/10 pt-5">
        <div>
          <p class="font-medium text-red-600">Organizasyondan çıkar</p>
          <p class="text-xs text-black/40">Geçmiş ticket ve mesajlar korunur.</p>
        </div>

        <p v-if="deactivation.loading" class="text-sm text-black/40">Bilgiler yükleniyor...</p>
        <button v-else-if="deactivation.error" type="button" class="button border border-black/10 bg-white px-3.5 text-black" @click="loadDeactivation">Tekrar dene</button>
        <template v-else-if="deactivation.loaded">
          <p v-if="deactivation.activeTicketCount" class="text-sm text-black/55">{{ deactivation.activeTicketCount }} aktif ticket başka bir kullanıcıya atanacak.</p>
          <select v-if="deactivation.activeTicketCount" v-model="deactivation.reassignTo" class="w-full rounded-lg border border-black/10 bg-white px-3 py-2 outline-none">
            <option value="">Yeni sorumlu seç</option>
            <option v-for="user in replacementUsers" :key="user.auth_user_id" :value="user.auth_user_id">{{ user.first_name }} {{ user.last_name }}</option>
          </select>
          <button type="button" class="button bg-red-600 px-3.5" :disabled="deactivation.submitting" @click="removeFromOrganization">
            <span class="btn-label" :class="{ loading: deactivation.submitting }">Organizasyondan çıkar</span>
            <UiSpinner class="btn-loader size-4" :class="{ loading: deactivation.submitting }" />
          </button>
        </template>
      </div>
    </div>

    <div class="flex items-center justify-between">
      <p class="text-left text-xs text-black/30">
        Kullanıcı bilgileri sistem genelinde <br />
        ticket ve mesajlarda görünür.
      </p>

      <button class="button bg-blue-500 px-3.5" :disabled="saving || !canSubmit" @click="save">
        <span class="btn-label" :class="{ loading: saving }">Kaydet</span>
        <UiSpinner class="btn-loader size-4" :class="{ loading: saving }" />
      </button>
    </div>
  </section>
</template>
