<script setup lang="ts">
import { toast } from "vue-sonner";

const supabase = useSupabaseClient();
const { avatarUrl } = useAvatar();
const { me, teams, updateMe, createOrgUser, updateOrgUser, addTeamMember, removeTeamMember } = useWorkspace();

const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    mode?: AppProfileMode;
    userId?: string | null;
    users?: AppProfileModalUser[] | null;
    orgId?: string;
  }>(),
  {
    mode: "self",
    userId: null,
    users: null,
    orgId: undefined,
  },
);

const emit = defineEmits<{
  (e: "update:modelValue", v: boolean): void;
  (e: "saved"): void;
  (e: "created"): void;
}>();

const saving = ref(false);
const createTeamIds = ref<string[]>([]);
const teamSelection = ref("");
const teamSavingKey = ref("");
const fileInput = ref<HTMLInputElement | null>(null);
const selectedFile = ref<File | null>(null);
const previewUrl = ref("");
const removeAvatar = ref(false);

const MAX_SIZE = 5 * 1024 * 1024;
const VALID_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const form = reactive({ firstName: "", lastName: "", email: "", role: "staff" as AppRole, description: "", avatarPath: "" });

const selectedUser = computed(() => {
  if (props.mode !== "edit" || !props.userId) return null;
  return props.users?.find((u) => u.auth_user_id === props.userId) ?? null;
});

const selectedUserTeams = computed(() => {
  if (props.mode !== "edit" || !props.userId) return [];
  return teams.value.filter((team) => team.members.some((member) => member.auth_user_id === props.userId));
});

const selfTeams = computed(() => {
  if (props.mode !== "self" || !me.value?.auth_user_id) return [];
  return teams.value.filter((team) => team.members.some((member) => member.auth_user_id === me.value?.auth_user_id));
});

const createUserTeams = computed(() => {
  if (props.mode !== "create") return [];
  const selectedTeamIds = new Set(createTeamIds.value);
  return teams.value.filter((team) => selectedTeamIds.has(team.id));
});

const visibleTeams = computed(() => {
  if (props.mode === "create") return createUserTeams.value;
  if (props.mode === "edit") return selectedUserTeams.value;
  if (props.mode === "self") return selfTeams.value;
  return [];
});

const availableTeams = computed(() => {
  if (props.mode === "self") return [];
  if (props.mode === "edit" && !props.userId) return [];

  const selectedTeamIds = new Set(visibleTeams.value.map((team) => team.id));
  return teams.value.filter((team) => !selectedTeamIds.has(team.id));
});

const initialAvatarPath = ref("");

const resetTransient = () => {
  selectedFile.value = null;
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value);
  previewUrl.value = "";
  removeAvatar.value = false;
};

watch(
  () => [props.modelValue, props.mode, props.userId, selectedUser.value?.auth_user_id] as const,
  (open) => {
    if (!open[0]) return;

    if (props.mode === "create") {
      form.firstName = "";
      form.lastName = "";
      form.email = "";
      form.role = "staff";
      form.description = "";
      form.avatarPath = "";
      initialAvatarPath.value = "";
      createTeamIds.value = [];
      teamSelection.value = "";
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
      initialAvatarPath.value = form.avatarPath;
      createTeamIds.value = [];
      teamSelection.value = "";
      resetTransient();
      return;
    }

    form.firstName = me.value?.first_name ?? "";
    form.lastName = me.value?.last_name ?? "";
    form.email = me.value?.email ?? "";
    form.role = (me.value?.role as AppRole | undefined) ?? "staff";
    form.description = me.value?.description ?? "";
    form.avatarPath = me.value?.avatar_path ?? "";
    initialAvatarPath.value = form.avatarPath;
    createTeamIds.value = [];
    teamSelection.value = "";
    resetTransient();
  },
  { immediate: true },
);

const avatarSrc = computed(() => {
  if (previewUrl.value) return previewUrl.value;
  if (!removeAvatar.value && form.avatarPath) {
    return avatarUrl(form.avatarPath);
  }
  return "";
});

const chooseAvatar = () => fileInput.value?.click();

const onFileChange = (e: Event) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  if (!VALID_TYPES.includes(file.type) || file.size > MAX_SIZE) return;

  selectedFile.value = file;
  removeAvatar.value = false;
  previewUrl.value && URL.revokeObjectURL(previewUrl.value);
  previewUrl.value = URL.createObjectURL(file);
  (e.target as HTMLInputElement).value = "";
};

const markAvatarForRemoval = () => {
  selectedFile.value = null;
  previewUrl.value = "";
  removeAvatar.value = true;
};

const save = async () => {
  if (saving.value) return;
  saving.value = true;

  try {
    let newAvatarPath = form.avatarPath;
    const oldAvatar = initialAvatarPath.value;
    const fileForCreate = selectedFile.value;

    const targetUserId = props.mode === "self" ? me.value?.auth_user_id : props.userId;
    const targetOrgId = props.mode === "self" ? me.value?.org_id : props.orgId || selectedUser.value?.org_id || me.value?.org_id;

    if (selectedFile.value && props.mode !== "create") {
      if (targetUserId && targetOrgId) {
        const ext = selectedFile.value.name.split(".").pop()?.toLowerCase() || "png";
        newAvatarPath = `${targetOrgId}/${targetUserId}/avatar-${Date.now()}.${ext}`;

        await supabase.storage.from("user-avatars").upload(newAvatarPath, selectedFile.value, { upsert: true });
      }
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
        const ext = fileForCreate.name.split(".").pop()?.toLowerCase() || "png";
        const createdAvatarPath = `${targetOrgId}/${createdUserId}/avatar-${Date.now()}.${ext}`;

        await supabase.storage.from("user-avatars").upload(createdAvatarPath, fileForCreate, {
          upsert: true,
          contentType: fileForCreate.type,
        });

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
      emit("saved");
    }

    if (props.mode !== "create" && oldAvatar && oldAvatar !== newAvatarPath) {
      await supabase.storage.from("user-avatars").remove([oldAvatar]);
    }

    emit("update:modelValue", false);
  } catch (error: any) {
    const message = error?.data?.statusMessage || error?.data?.message || error?.statusMessage || error?.message || "Bir hata oluştu.";
    toast.error(message);
  } finally {
    saving.value = false;
  }
};

const addSelectedUserToTeam = async () => {
  if (!teamSelection.value) return;

  if (props.mode === "create") {
    createTeamIds.value = [...createTeamIds.value, teamSelection.value];
    teamSelection.value = "";
    return;
  }

  if (props.mode !== "edit" || !props.userId) return;

  teamSavingKey.value = `${teamSelection.value}:${props.userId}:add`;

  try {
    await addTeamMember(teamSelection.value, { userId: props.userId });
    teamSelection.value = "";
  } catch (error: any) {
    const message = error?.data?.statusMessage || error?.data?.message || error?.statusMessage || error?.message || "Bir hata oluştu.";
    toast.error(message);
  } finally {
    teamSavingKey.value = "";
  }
};

const removeSelectedUserFromTeam = async (teamId: string) => {
  if (props.mode === "create") {
    createTeamIds.value = createTeamIds.value.filter((id) => id !== teamId);
    return;
  }

  if (props.mode !== "edit" || !props.userId) return;

  teamSavingKey.value = `${teamId}:${props.userId}:remove`;

  try {
    await removeTeamMember(teamId, props.userId);
  } catch (error: any) {
    const message = error?.data?.statusMessage || error?.data?.message || error?.statusMessage || error?.message || "Bir hata oluştu.";
    toast.error(message);
  } finally {
    teamSavingKey.value = "";
  }
};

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
</script>

<template>
  <UModal
    :open="modelValue"
    :title="title"
    :description="`${form.firstName} ${form.lastName}`.trim() || 'Profil'"
    @update:open="emit('update:modelValue', $event)"
    :ui="{ content: 'rounded-3xl ring-0 w-96', overlay: 'backdrop-blur-sm bg-elevated/10' }"
  >
    <template #content>
      <div class="p-6 space-y-6">
        <p class="font-semibold">{{ title }}</p>

        <div class="flex pt-2 flex-col gap-4 items-center">
          <div class="relative group mb-6">
            <AppAvatar :src="avatarSrc" :name="`${form.firstName} ${form.lastName}`.trim()" size="3xl" class="size-30 shadow-xl" />
            <input ref="fileInput" type="file" accept="image/jpeg,image/png,image/webp,image/gif" class="hidden" @change="onFileChange" />
            <div class="absolute bottom-0 right-0">
              <UPopover :content="{ side: 'bottom', align: 'start' }" :ui="{ content: 'rounded-xl ring-0 shadow-lg border border-black/10 bg-white p-1' }">
                <button type="button" class="shadow-md cursor-pointer inline-flex p-1.5 rounded-full bg-white">
                  <UIcon name="i-akar-icons-pencil" class="size-3.5" />
                </button>

                <template #content="{ close }">
                  <div class="flex flex-col min-w-40">
                    <button
                      type="button"
                      class="flex items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-black/5 transition"
                      @click="
                        chooseAvatar();
                        close();
                      "
                    >
                      <UIcon name="i-akar-icons-camera" class="size-3" />
                      <span>Avatar sec</span>
                    </button>
                    <button
                      v-if="avatarSrc"
                      type="button"
                      class="flex items-center gap-2 rounded-lg px-2.5 py-2 text-red-600 hover:bg-red-50 transition"
                      @click="
                        markAvatarForRemoval();
                        close();
                      "
                    >
                      <UIcon name="i-akar-icons-trash-can" class="size-3" />
                      <span>Avatari kaldir</span>
                    </button>
                  </div>
                </template>
              </UPopover>
            </div>
          </div>
        </div>

        <div class="space-y-4">
          <div class="border border-black/15 p-2.5 flex flex-col space-y-1 rounded-lg">
            <label class="text-black/40"> Ad </label>
            <input v-model="form.firstName" placeholder="İsim" class="w-full outline-none" />
          </div>

          <div class="border border-black/15 p-2.5 flex flex-col space-y-1 rounded-lg">
            <label class="text-black/40"> Soyad </label>
            <input v-model="form.lastName" placeholder="Soyisim" class="w-full outline-none" />
          </div>

          <div class="border border-black/15 p-2.5 flex flex-col space-y-1 rounded-lg">
            <label class="text-black/40"> E-posta </label>
            <input
              v-model="form.email"
              type="email"
              :readonly="mode === 'self'"
              :disabled="mode === 'self'"
              variant="none"
              :ui="{ base: 'p-0 rounded-none' }"
              placeholder="ornek@firma.com"
              class="w-full outline-none"
            />
          </div>

          <div v-if="mode !== 'self'" class="border border-black/15 p-2.5 flex flex-col space-y-1 rounded-lg">
            <label class="text-black/40"> Rol </label>
            <USelect v-model="form.role" :items="['staff', 'manager']" variant="none" :ui="{ base: 'p-0 rounded-none text-xs', item: 'text-xs' }" class="w-full" />
          </div>

          <div class="border border-black/15 p-2.5 flex flex-col space-y-1 rounded-lg">
            <label class="text-black/40"> İş Tanımı </label>
            <input v-model="form.description" placeholder="İş ünvanınız" class="w-full outline-none" />
          </div>

          <div class="border border-black/15 p-2.5 flex flex-col space-y-3 rounded-lg">
            <label class="text-black/40"> Takımlar </label>

            <div v-if="visibleTeams.length" class="flex flex-wrap gap-2">
              <div v-for="team in visibleTeams" :key="team.id" class="inline-flex items-center gap-2 rounded-full bg-black/5 px-2.5 py-1">
                <span class="text-xs">{{ team.name }}</span>
                <span class="text-[10px] text-black/45">{{ team.members.length }} üye</span>
                <button
                  v-if="mode !== 'self'"
                  type="button"
                  class="text-black/40 transition hover:text-red-600"
                  :disabled="mode === 'edit' && teamSavingKey === `${team.id}:${userId}:remove`"
                  @click="removeSelectedUserFromTeam(team.id)"
                >
                  <UIcon name="i-akar-icons-cross" class="size-3" />
                </button>
              </div>
            </div>

            <p v-else class="text-xs text-black/45">
              {{ mode === "create" ? "Henüz takım seçilmedi." : mode === "self" ? "Henüz bir takıma dahil değilsin." : "Henüz takımı yok." }}
            </p>

            <div v-if="mode !== 'self' && availableTeams.length" class="flex items-center gap-2">
              <select v-model="teamSelection" class="min-w-0 flex-1 rounded-lg border border-black/10 bg-white px-3 py-2 text-sm outline-none">
                <option value="">Takım seç</option>
                <option v-for="team in availableTeams" :key="team.id" :value="team.id">{{ team.name }}</option>
              </select>

              <button
                type="button"
                class="rounded-lg border border-black/10 px-3 py-2 text-sm disabled:opacity-50"
                :disabled="!teamSelection || (mode === 'edit' && teamSavingKey === `${teamSelection}:${userId}:add`)"
                @click="addSelectedUserToTeam"
              >
                Takıma ekle
              </button>
            </div>
          </div>

          <p v-if="mode === 'self'" class="text-black/30 text-center">Kullanıcı bilgileriniz sistem genelinde ticket ve mesajlarda görünür.</p>
        </div>

        <div class="flex gap-3 justify-end">
          <UButton variant="ghost" color="neutral" :disabled="saving" @click="$emit('update:modelValue', false)" class="text-xs cursor-pointer transition">
            <span class="mt-0.5"> İptal </span>
          </UButton>
          <UButton :loading="saving" :disabled="saving || !canSubmit" @click="save" class="font-bold text-xs cursor-pointer transition">
            <span class="mt-0.5">{{ saving ? "Kaydediliyor…" : mode === "create" ? "Kullanıcı ekle" : "Kaydet" }}</span>
          </UButton>
        </div>
      </div>
    </template>
  </UModal>
</template>
