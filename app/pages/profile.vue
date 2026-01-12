<script setup lang="ts">
const supabase = useSupabaseClient();

const { data: me } = await useFetch("/api/me");

const signOut = async () => {
  await supabase.auth.signOut();
  await navigateTo("/");
};
</script>

<template>
  <div class="flex">
    <section class="flex flex-col gap-3 p-4">
      <pre class="font-courier-prime">{{ me }}</pre>
      <button class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500" @click="signOut">Çıkış</button>
    </section>
  </div>
</template>
