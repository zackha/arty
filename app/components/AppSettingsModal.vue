<!-- app/components/AppSettingsModal.vue -->
<script setup lang="ts">
const supabase = useSupabaseClient();

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  (e: "update:open", value: boolean): void;
}>();

const { organization, users } = useWorkspace();
const data = computed(() => (organization.value ? { organization: organization.value, users: users.value } : null));

const orgUpdateOpen = ref(false);
const profileOpen = ref(false);
const profileMode = ref<"create" | "edit">("edit");
const profileUserId = ref<string | null>(null);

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
  const p = data.value?.organization?.logo_path;
  if (!p) return "";
  return supabase.storage.from("org-logos").getPublicUrl(p).data.publicUrl;
});

const userAvatarUrl = (avatarPath?: string | null) => {
  if (!avatarPath) return "";
  return supabase.storage.from("user-avatars").getPublicUrl(avatarPath).data.publicUrl;
};
</script>

<template>
  <UModal :open="props.open" title="Ayarlar" @update:open="emit('update:open', $event)">
    <template #body>
      <Transition name="page" mode="out-in">
        <div v-if="!data" class="space-y-2 p-3 h-80 items-center justify-center flex">Yükleniyor...</div>

        <div v-else class="p-3 space-y-5">
          <!-- Organization -->
          <div class="flex flex-col justify-center items-center space-y-2 relative">
            <UAvatar :src="orgLogoUrl" :alt="data.organization.name" size="3xl" />
            <div class="flex items-center space-x-3">
              <span class="text-center">{{ data.organization.name }}</span>
            </div>
            <button class="absolute top-1 right-7 cursor-pointer" @click="orgUpdateOpen = true">
              <UIcon name="i-akar-icons-edit" />
            </button>
            <OrgUpdateModal v-model:open="orgUpdateOpen" :organization="data.organization" />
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
      </Transition>

      <AppProfileModal v-model="profileOpen" :mode="profileMode" :user-id="profileUserId" :users="data?.users" :org-id="data?.organization?.id" />
    </template>
  </UModal>
</template>
