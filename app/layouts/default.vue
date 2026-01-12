<script setup lang="ts">
const user = useSupabaseUser();

const { data: me } = await useFetch("/api/me");
</script>

<template>
  <main class="flex flex-col items-center">
    <section v-if="user" class="w-full border border-dotted">
      <header class="flex items-center justify-between border-b border-dotted bg-gray-200 p-2">
        <NuxtLink to="/" class="font-bold italic tracking-[3px]">raysdesk...</NuxtLink>
        <NuxtLink to="/profile" class="px-1 py-0.5 hover:bg-red-600 hover:text-white">
          {{ [me.first_name, me.last_name].filter(Boolean).join(" ") }}
        </NuxtLink>
      </header>

      <div class="flex h-72">
        <nav class="flex flex-col justify-between border-r border-dotted bg-gray-200 p-2">
          <div />
          <NuxtLink to="/settings" class="px-1 py-0.5 hover:bg-red-600 hover:text-white">{{ me.organization?.name }}</NuxtLink>
        </nav>

        <div class="flex items-center justify-center mx-auto max-w-xl">
          <slot />
        </div>
      </div>
    </section>

    <section v-else class="flex flex-col items-center justify-center text-center">
      <h1 class="mb-2.5 text-2xl">raysdesk</h1>
      <p class="mb-2 text-black/50">basit ve sade bir talep yönetim sistemi.</p>
      <div class="flex items-center gap-2">
        <NuxtLink to="/login" class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500"> Giriş Yap </NuxtLink>
        <NuxtLink to="/register" class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500"> Kayıt Ol </NuxtLink>
      </div>
    </section>
  </main>
</template>
