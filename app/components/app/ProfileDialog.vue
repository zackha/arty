<script setup lang="ts">
import { toast } from "vue-sonner";

const { me, updateMe, createOrgUser, updateOrgUser, addTeamMember } = useWorkspace();
const { uploadUserAvatar, removeFromBucket } = useFileStorage();
const { updatePassword } = useAuth();

const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    mode?: AppProfileMode;
    orgId?: string;
    userId?: string | null;
    users?: WorkspaceUser[] | null;
  }>(),
  {
    mode: "self",
    orgId: undefined,
    userId: null,
    users: null,
  },
);

const emit = defineEmits<{
  (e: "created"): void;
  (e: "saved"): void;
  (e: "update:modelValue", value: boolean): void;
}>();

const saving = ref(false);
const createTeamIds = ref<string[]>([]);
const selectedFile = ref<File | null>(null);
const removeAvatar = ref(false);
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

const selectedUser = computed(() => {
  if (props.mode !== "edit" || !props.userId) return null;
  return props.users?.find((user) => user.auth_user_id === props.userId) ?? null;
});

const resetTransient = () => {
  selectedFile.value = null;
  removeAvatar.value = false;
};

watch(
  () => [props.modelValue, props.mode, props.userId, selectedUser.value?.auth_user_id] as const,
  ([isOpen]) => {
    if (!isOpen) return;

    if (props.mode === "create") {
      form.firstName = "";
      form.lastName = "";
      form.email = "";
      form.role = "staff";
      form.description = "";
      form.avatarPath = "";
      newPassword.value = "";
      initialAvatarPath.value = "";
      createTeamIds.value = [];
      resetTransient();
      return;
    }

    if (props.mode === "edit") {
      const user = selectedUser.value;
      form.firstName = user?.first_name ?? "";
      form.lastName = user?.last_name ?? "";
      form.email = user?.email ?? "";
      form.role = user?.role ?? "staff";
      form.description = user?.description ?? "";
      form.avatarPath = user?.avatar_path ?? "";
      newPassword.value = "";
      initialAvatarPath.value = form.avatarPath;
      createTeamIds.value = [];
      resetTransient();
      return;
    }

    form.firstName = me.value?.first_name ?? "";
    form.lastName = me.value?.last_name ?? "";
    form.email = me.value?.email ?? "";
    form.role = (me.value?.role as AppRole | undefined) ?? "staff";
    form.description = me.value?.description ?? "";
    form.avatarPath = me.value?.avatar_path ?? "";
    newPassword.value = "";
    initialAvatarPath.value = form.avatarPath;
    createTeamIds.value = [];
    resetTransient();
  },
  { immediate: true },
);

const canSubmit = computed(() => {
  const firstName = form.firstName.trim();
  const lastName = form.lastName.trim();
  const email = form.email.trim();

  if (!firstName || !lastName || !email) return false;
  if (props.mode === "edit") return !!props.userId;
  return true;
});

const title = computed(() => {
  if (props.mode === "create") return "Kullanıcı ekle";
  if (props.mode === "edit") return "Kullanıcı düzenle";
  return "Profil düzenle";
});

const save = async () => {
  if (saving.value) return;
  saving.value = true;

  try {
    if (newPassword.value && newPassword.value.length < 8) throw new Error("Şifre en az 8 karakter olmalı.");

    let newAvatarPath = form.avatarPath;
    const oldAvatar = initialAvatarPath.value;
    const fileForCreate = selectedFile.value;

    const targetUserId = props.mode === "self" ? me.value?.auth_user_id : props.userId;
    const targetOrgId = props.mode === "self" ? me.value?.org_id : props.orgId || selectedUser.value?.org_id || me.value?.org_id;

    if (selectedFile.value && props.mode !== "create" && targetUserId && targetOrgId) {
      newAvatarPath = await uploadUserAvatar(targetOrgId, targetUserId, selectedFile.value);
    }

    if (removeAvatar.value) newAvatarPath = "";

    if (props.mode === "create") {
      const createdUserId = await createOrgUser({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        description: form.description.trim(),
        role: form.role,
      });

      if (fileForCreate && createdUserId && targetOrgId) {
        const createdAvatarPath = await uploadUserAvatar(targetOrgId, createdUserId, fileForCreate);

        await updateOrgUser(createdUserId, {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          email: form.email.trim(),
          role: form.role,
          description: form.description.trim(),
          avatarPath: createdAvatarPath,
        });
      }

      for (const teamId of createTeamIds.value) {
        await addTeamMember(teamId, { userId: createdUserId });
      }

      toast.success("Davet maili gönderildi.");
      emit("created");
    } else if (props.mode === "edit" && props.userId) {
      const previousEmail = (selectedUser.value?.email || "").trim().toLowerCase();
      const nextEmail = form.email.trim().toLowerCase();

      await updateOrgUser(props.userId, {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        role: form.role,
        description: form.description.trim(),
        avatarPath: newAvatarPath,
        newPassword: newPassword.value || undefined,
      });

      if (previousEmail !== nextEmail) {
        toast.success("Yeni giriş linki güncel e-posta adresine gönderildi.");
      }

      emit("saved");
    } else {
      await updateMe({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        description: form.description.trim(),
        avatarPath: newAvatarPath,
      });
      if (newPassword.value) await updatePassword(newPassword.value);
      emit("saved");
    }

    if (props.mode !== "create" && oldAvatar && oldAvatar !== newAvatarPath) {
      await removeFromBucket("user-avatars", [oldAvatar]);
    }

    emit("update:modelValue", false);
  } catch (error: any) {
    const message = error?.data?.statusMessage || error?.data?.message || error?.statusMessage || error?.message || "Bir hata oluştu.";
    toast.error(message);
  } finally {
    saving.value = false;
  }
};
</script>

<template>
  <UModal :open="modelValue" :title="title" :description="`${form.firstName} ${form.lastName}`.trim() || 'Profil'" @update:open="emit('update:modelValue', $event)">
    <template #content>
      <div class="space-y-6 p-6">
        <AppProfileHeader :title="title" />

        <AppProfileAvatarSection
          v-model:selected-file="selectedFile"
          v-model:remove-avatar="removeAvatar"
          :avatar-path="form.avatarPath"
          :first-name="form.firstName"
          :last-name="form.lastName" />

        <AppProfileDetailsSection
          v-model:first-name="form.firstName"
          v-model:last-name="form.lastName"
          v-model:email="form.email"
          v-model:role="form.role"
          v-model:description="form.description"
          v-model:new-password="newPassword"
          :mode="mode" />

        <AppProfileTeamsSection v-model:selected-team-ids="createTeamIds" :mode="mode" :open="modelValue" :user-id="userId" />

        <AppProfileActions :can-submit="canSubmit" :mode="mode" :saving="saving" @close="emit('update:modelValue', false)" @submit="save" />
      </div>
    </template>
  </UModal>
</template>
