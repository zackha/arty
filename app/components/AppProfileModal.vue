<!-- app/components/AppProfileModal.vue -->
<script setup lang="ts">
const supabase = useSupabaseClient();

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  (e: "update:open", value: boolean): void;
}>();

const { data, refresh } = useLazyFetch("/api/me", { default: () => null });

const profileEditOpen = ref(false);

const avatarUrl = computed(() => {
  const p = data.value?.avatar_path;
  if (!p) return "";
  return supabase.storage.from("user-avatars").getPublicUrl(p).data.publicUrl;
});

const signOut = async () => {
  await supabase.auth.signOut();
  await navigateTo("/");
};
</script>

<template>
  <UModal :open="props.open" title="Profil" @update:open="emit('update:open', $event)">
    <template #body>
      <Transition name="page" mode="out-in">
        <div v-if="!data" class="flex items-center justify-center">Yükleniyor...</div>

        <div v-else class="relative flex flex-col items-center space-y-2">
          <UAvatar :src="avatarUrl" :alt="[data.first_name, data.last_name].filter(Boolean).join(' ')" size="3xl" />

          <span class="text-center">{{ data.first_name }} {{ data.last_name }}</span>
          <span>{{ data.email }}</span>
          <span>{{ data.role }}</span>
          <span>{{ data.description }}</span>

          <button class="absolute top-1 right-1 cursor-pointer" @click="profileEditOpen = true" aria-label="Edit profile">
            <UIcon name="i-akar-icons-edit" />
          </button>

          <ProfileUpdateModal v-model:open="profileEditOpen" :me="data" @saved="refresh()" />

          <button class="bg-red-600 px-2 py-1 text-white hover:bg-red-500 cursor-pointer" @click="signOut">Çıkış</button>
        </div>
      </Transition>
    </template>
  </UModal>
</template>
