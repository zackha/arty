<!-- app/components/AppSettingsModal.vue -->
<script setup lang="ts">
import { toast } from "vue-sonner";

const supabase = useSupabaseClient();

const props = defineProps<{
  modelValue: boolean;
}>();

const emit = defineEmits<{
  (e: "update:modelValue", value: boolean): void;
}>();

const { organization, users, updateOrganization } = useWorkspace();
const data = computed(() => (organization.value ? { organization: organization.value, users: users.value } : null));

const profileOpen = ref(false);
const profileMode = ref<"create" | "edit">("edit");
const profileUserId = ref<string | null>(null);

const orgSaving = ref(false);
const orgSaveQueued = ref(false);
let orgNameDebounceTimer: ReturnType<typeof setTimeout> | null = null;
const orgFileInput = ref<HTMLInputElement | null>(null);
const orgSelectedFile = ref<File | null>(null);
const orgPreviewUrl = ref("");
const orgRemoveLogo = ref(false);
const orgForm = reactive({ name: "", logoPath: "" });
const initialOrgLogoPath = ref("");

const MAX_SIZE = 5 * 1024 * 1024;
const VALID_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const resetOrgTransient = () => {
  orgSelectedFile.value = null;
  if (orgPreviewUrl.value) URL.revokeObjectURL(orgPreviewUrl.value);
  orgPreviewUrl.value = "";
  orgRemoveLogo.value = false;
};

watch(
  () => [props.modelValue, data.value?.organization?.id] as const,
  (open) => {
    if (!open[0] || !data.value?.organization) return;

    orgForm.name = data.value.organization.name ?? "";
    orgForm.logoPath = data.value.organization.logo_path ?? "";
    initialOrgLogoPath.value = orgForm.logoPath;
    resetOrgTransient();
  },
  { immediate: true },
);

const openUserCreate = () => {
  profileMode.value = "create";
  profileUserId.value = null;
  profileOpen.value = true;
};

const openUserEdit = (id: string) => {
  profileMode.value = "edit";
  profileUserId.value = id;
  profileOpen.value = true;
};

const orgLogoUrl = computed(() => {
  if (orgPreviewUrl.value) return orgPreviewUrl.value;
  if (!orgRemoveLogo.value && orgForm.logoPath) {
    return supabase.storage.from("org-logos").getPublicUrl(orgForm.logoPath).data.publicUrl;
  }
  return "";
});

const chooseOrgLogo = () => orgFileInput.value?.click();

const onOrgFileChange = (e: Event) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  if (!VALID_TYPES.includes(file.type) || file.size > MAX_SIZE) return;

  orgSelectedFile.value = file;
  orgRemoveLogo.value = false;
  orgPreviewUrl.value && URL.revokeObjectURL(orgPreviewUrl.value);
  orgPreviewUrl.value = URL.createObjectURL(file);
  (e.target as HTMLInputElement).value = "";

  void saveOrganizationInfo();
};

const markOrgLogoForRemoval = () => {
  orgSelectedFile.value = null;
  orgPreviewUrl.value = "";
  orgRemoveLogo.value = true;

  void saveOrganizationInfo();
};

const saveOrganizationInfo = async () => {
  if (!data.value?.organization?.id || !orgForm.name.trim()) return;

  if (orgSaving.value) {
    orgSaveQueued.value = true;
    return;
  }

  orgSaving.value = true;
  const previousName = data.value.organization.name ?? "";
  const previousLogoPath = data.value.organization.logo_path ?? "";

  try {
    const orgId = data.value.organization.id;
    const oldLogoPath = initialOrgLogoPath.value;
    const nextName = orgForm.name.trim();
    let newLogoPath = orgForm.logoPath;

    if (orgSelectedFile.value) {
      const ext = orgSelectedFile.value.name.split(".").pop()?.toLowerCase() || "png";
      newLogoPath = `${orgId}/logo-${Date.now()}.${ext}`;

      await supabase.storage.from("org-logos").upload(newLogoPath, orgSelectedFile.value, {
        upsert: true,
        contentType: orgSelectedFile.value.type,
      });
    }

    if (orgRemoveLogo.value) newLogoPath = "";

    if (organization.value) {
      organization.value = {
        ...organization.value,
        name: nextName,
        logo_path: newLogoPath || null,
      };
    }

    await updateOrganization({
      name: nextName,
      logoPath: newLogoPath,
    });

    if (oldLogoPath && oldLogoPath !== newLogoPath) {
      await supabase.storage.from("org-logos").remove([oldLogoPath]);
    }

    initialOrgLogoPath.value = newLogoPath;
    orgForm.logoPath = newLogoPath;
    resetOrgTransient();
  } catch (error: any) {
    if (organization.value) {
      organization.value = {
        ...organization.value,
        name: previousName,
        logo_path: previousLogoPath || null,
      };
    }

    const message = error?.data?.statusMessage || error?.data?.message || error?.statusMessage || error?.message || "Bir hata oluştu.";
    toast.error(message);
  } finally {
    orgSaving.value = false;

    if (orgSaveQueued.value) {
      orgSaveQueued.value = false;
      void saveOrganizationInfo();
    }
  }
};

watch(
  () => orgForm.name,
  (nextName) => {
    if (!props.modelValue || !data.value?.organization) return;
    if (orgNameDebounceTimer) clearTimeout(orgNameDebounceTimer);

    orgNameDebounceTimer = setTimeout(() => {
      if (!props.modelValue || !data.value?.organization) return;

      const currentName = data.value.organization.name ?? "";
      if (!nextName.trim() || nextName.trim() === currentName) return;

      void saveOrganizationInfo();
    }, 450);
  },
);

onBeforeUnmount(() => {
  if (orgNameDebounceTimer) clearTimeout(orgNameDebounceTimer);
});

const userAvatarUrl = (avatarPath?: string | null) => {
  if (!avatarPath) return "";
  return supabase.storage.from("user-avatars").getPublicUrl(avatarPath).data.publicUrl;
};
</script>

<template>
  <UModal
    :open="modelValue"
    title="Ayarlar"
    description="Organizasyon ayarları"
    @update:open="emit('update:modelValue', $event)"
    :ui="{ content: 'rounded-3xl ring-0 w-96', overlay: 'backdrop-blur-sm bg-elevated/10' }"
  >
    <template #content>
      <div v-if="data" class="p-6 space-y-6">
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <p class="font-semibold">Organizasyon</p>
            <svg v-if="orgSaving" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" class="size-4">
              <g>
                <rect width="2" height="5" x="11" y="1" fill="currentColor" opacity=".14" />
                <rect width="2" height="5" x="11" y="1" fill="currentColor" opacity=".29" transform="rotate(30 12 12)" />
                <rect width="2" height="5" x="11" y="1" fill="currentColor" opacity=".43" transform="rotate(60 12 12)" />
                <rect width="2" height="5" x="11" y="1" fill="currentColor" opacity=".57" transform="rotate(90 12 12)" />
                <rect width="2" height="5" x="11" y="1" fill="currentColor" opacity=".71" transform="rotate(120 12 12)" />
                <rect width="2" height="5" x="11" y="1" fill="currentColor" opacity=".86" transform="rotate(150 12 12)" />
                <rect width="2" height="5" x="11" y="1" fill="currentColor" transform="rotate(180 12 12)" />
                <animateTransform
                  attributeName="transform"
                  calcMode="discrete"
                  dur="0.75s"
                  repeatCount="indefinite"
                  type="rotate"
                  values="0 12 12;30 12 12;60 12 12;90 12 12;120 12 12;150 12 12;180 12 12;210 12 12;240 12 12;270 12 12;300 12 12;330 12 12;360 12 12"
                />
              </g>
            </svg>
          </div>

          <div class="flex pt-2 flex-col gap-4 items-center">
            <div class="relative group mb-2">
              <UAvatar :src="orgLogoUrl" :alt="orgForm.name || data.organization.name" size="3xl" class="size-30 shadow-xl" />
              <input ref="orgFileInput" type="file" accept="image/jpeg,image/png,image/webp,image/gif" class="hidden" @change="onOrgFileChange" />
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
                          chooseOrgLogo();
                          close();
                        "
                      >
                        <UIcon name="i-akar-icons-camera" class="size-3" />
                        <span>Logo seç</span>
                      </button>
                      <button
                        v-if="orgLogoUrl"
                        type="button"
                        class="flex items-center gap-2 rounded-lg px-2.5 py-2 text-red-600 hover:bg-red-50 transition"
                        @click="
                          markOrgLogoForRemoval();
                          close();
                        "
                      >
                        <UIcon name="i-akar-icons-trash-can" class="size-3" />
                        <span>Logoyu kaldır</span>
                      </button>
                    </div>
                  </template>
                </UPopover>
              </div>
            </div>

            <div class="border border-black/15 p-2.5 flex flex-col space-y-1 rounded-lg w-full">
              <label class="text-black/40">Organizasyon adı</label>
              <input v-model="orgForm.name" placeholder="Organizasyon adı" class="w-full outline-none" />
            </div>
          </div>
        </div>

        <!-- Users -->
        <div class="flex flex-col space-y-2">
          <div class="flex items-center justify-between">
            <div>{{ data.users.length }} kullanıcı</div>
          </div>

          <div class="flex flex-col bg-black/5 p-2 rounded-xl">
            <button @click="openUserCreate" class="flex cursor-pointer items-center p-3 rounded-lg hover:bg-black/5 space-x-2">
              <div class="flex size-7 text-2xl items-center justify-center rounded-full bg-[#e1e1e1] text-[#a3a3a3]" aria-hidden="true"><span class="mt-0.5">+</span></div>
              <div class="">Kullanıcı ekle</div>
            </button>

            <button
              v-for="user in data.users"
              :key="user.auth_user_id"
              type="button"
              class="flex space-x-7 p-3 rounded-lg hover:bg-black/5 justify-between w-full text-left cursor-pointer"
              @click="openUserEdit(user.auth_user_id)"
            >
              <div class="flex space-x-2">
                <UAvatar :src="userAvatarUrl(user.avatar_path)" :alt="[user.first_name, user.last_name].filter(Boolean).join(' ')" size="sm" />

                <div class="flex flex-col">
                  <span>{{ user.first_name }} {{ user.last_name }}</span>
                  <span class="text-[9px] text-black/60">{{ user.description }}</span>
                </div>
              </div>

              <span v-if="user.role === 'manager'" class="text-[9px] text-black/60">admin</span>
            </button>
          </div>
        </div>
      </div>

      <AppProfileModal v-model="profileOpen" :mode="profileMode" :user-id="profileUserId" :users="data?.users" :org-id="data?.organization?.id" />
    </template>
  </UModal>
</template>
