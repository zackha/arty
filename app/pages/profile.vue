<script setup lang="ts">
const supabase = useSupabaseClient();

const { data } = useLazyFetch("/api/me", {
  default: () => null,
});

useSeoMeta({
  title: computed(() => (data.value ? `${data.value?.first_name} ${data.value?.last_name}`.trim() : "")),
});

const signOut = async () => {
  await supabase.auth.signOut();
  await navigateTo("/");
};
</script>

<template>
  <section class="p-3">
    <div v-if="!data" class="space-y-2">
      <div class="h-4 w-48 animate-pulse rounded bg-zinc-200" />
      <div class="h-4 w-64 animate-pulse rounded bg-zinc-200" />
      <div class="h-4 w-56 animate-pulse rounded bg-zinc-200" />
      <div class="mt-4 h-8 w-24 animate-pulse rounded bg-zinc-200" />
    </div>

    <div v-else class="space-y-3">
      <pre class="font-courier-prime">{{ data }}</pre>
      <button class="bg-red-600 px-2 py-1 text-white hover:bg-red-500" @click="signOut">Çıkış</button>
    </div>
  </section>
</template>
