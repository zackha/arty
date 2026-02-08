<!-- app/components/AppProfileModal.vue -->
<script setup lang="ts">
const supabase = useSupabaseClient();

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  (e: "update:open", value: boolean): void;
}>();

const { me } = useWorkspaceState();

const profileEditOpen = ref(false);

const avatarUrl = computed(() => {
  const p = me.value?.avatar_path;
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
        <div v-if="!me" class="flex items-center justify-center">Yükleniyor...</div>

        <div v-else class="relative flex flex-col items-center space-y-2">
          <UAvatar :src="avatarUrl" :alt="[me.first_name, me.last_name].filter(Boolean).join(' ')" size="3xl" />

          <span class="text-center">{{ me.first_name }} {{ me.last_name }}</span>
          <span>{{ me.email }}</span>
          <span>{{ me.role }}</span>
          <span>{{ me.description }}</span>

          <button class="absolute top-1 right-1 cursor-pointer" @click="profileEditOpen = true" aria-label="Edit profile">
            <UIcon name="i-akar-icons-edit" />
          </button>

          <ProfileUpdateModal v-model:open="profileEditOpen" :me="me" />

          <button class="bg-red-600 px-2 py-1 text-white hover:bg-red-500 cursor-pointer" @click="signOut">Çıkış</button>
        </div>
      </Transition>
    </template>
  </UModal>
</template>
