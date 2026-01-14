<script setup lang="ts">
const supabase = useSupabaseClient();

const { data, refresh } = useLazyFetch("/api/me", { default: () => null });

useSeoMeta({
  title: computed(() => (data.value ? `${data.value.first_name} ${data.value.last_name}`.trim() : "")),
});

const open = ref(false);

const signOut = async () => {
  await supabase.auth.signOut();
  await navigateTo("/");
};
</script>

<template>
  <section class="p-3 flex flex-col justify-center space-y-5 h-80 max-w-32 mx-auto">
    <div v-if="!data" class="flex items-center justify-center">Yükleniyor...</div>

    <div v-else class="relative flex flex-col items-center space-y-2">
      <img src="https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png" alt="" class="h-12 w-12 rounded-full" />

      <span class="text-center">{{ data.first_name }} {{ data.last_name }}</span>

      <button class="absolute top-1 right-1 cursor-pointer" @click="open = true" aria-label="Edit profile">
        <UIcon name="i-dinkie-icons-pencil" />
      </button>

      <ProfileUpdateModal v-model:open="open" :me="data" @saved="refresh()" />
    </div>
    <button class="bg-red-600 px-2 py-1 text-white hover:bg-red-500" @click="signOut">Çıkış</button>
  </section>
</template>
