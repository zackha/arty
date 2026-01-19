<!-- app/pages/profile.vue -->
<script setup lang="ts">
const supabase = useSupabaseClient();

const { data, refresh } = useLazyFetch("/api/me", { default: () => null });

useSeoMeta({
  title: computed(() => (data.value ? `${data.value.first_name} ${data.value.last_name}`.trim() : "")),
});

const open = ref(false);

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
  <section class="p-3 flex flex-col justify-center h-80 max-w-32 mx-auto">
    <Transition name="page" mode="out-in">
      <div v-if="!data" class="flex items-center justify-center">Yükleniyor...</div>

      <div v-else class="relative flex flex-col items-center space-y-2">
        <UAvatar :src="avatarUrl" :alt="[data.first_name, data.last_name].filter(Boolean).join(' ')" size="3xl" />

        <span class="text-center">{{ data.first_name }} {{ data.last_name }}</span>
        <span>{{ data.email }}</span>
        <span>{{ data.role }}</span>
        <span>{{ data.description }}</span>

        <button class="absolute top-1 right-1 cursor-pointer" @click="open = true" aria-label="Edit profile">
          <UIcon name="i-dinkie-icons-pencil" />
        </button>

        <ProfileUpdateModal v-model:open="open" :me="data" @saved="refresh()" />

        <button class="bg-red-600 px-2 py-1 text-white hover:bg-red-500 cursor-pointer" @click="signOut">Çıkış</button>
      </div>
    </Transition>
  </section>
</template>
