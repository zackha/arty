<script setup lang="ts">
const supabase = useSupabaseClient();
const user = useSupabaseUser();
const { data } = await useFetch("/api/me");
const signOut = () => supabase.auth.signOut();
</script>

<template>
  <main class="flex flex-col items-center space-y-3">
    <div v-if="user" class="w-full border border-dotted">
      <header class="flex items-center justify-between border-b border-dotted bg-gray-200 p-2">
        <NuxtLink to="/" class="font-bold italic tracking-[3px]">raysdesk...</NuxtLink>
        <button class="cursor-pointer px-1 py-0.5 hover:bg-red-600 hover:text-white">{{ data?.first_name }} {{ data?.last_name }}</button>
      </header>

      <div class="flex">
        <nav class="flex flex-col justify-between border-r border-dotted bg-gray-200 p-2">
          <div />
          <button class="cursor-pointer px-1 py-0.5 hover:bg-red-600 hover:text-white">
            {{ data?.organization?.name }}
          </button>
        </nav>

        <section class="flex flex-col space-y-3 p-4">
          <pre class="font-courier-prime">{{ data }}</pre>
          <button class="cursor-pointer bg-red-600 px-1 py-0.5 text-white hover:bg-red-500" @click="signOut">Çıkış</button>
        </section>
      </div>
    </div>

    <section v-else class="flex flex-col items-center justify-center text-center">
      <h1 class="text-2xl mb-2.5">raysdesk</h1>
      <p class="mb-2 text-black/50">simple and fast ticket managment system.</p>
      <div class="flex gap-2 items-center">
        <NuxtLink to="/login" class="cursor-pointer bg-red-600 px-1 py-0.5 text-white hover:bg-red-500"> Giriş Yap </NuxtLink>
        <NuxtLink to="/register" class="cursor-pointer bg-red-600 px-1 py-0.5 text-white hover:bg-red-500"> Kayıt Ol </NuxtLink>
      </div>
    </section>
  </main>
</template>
