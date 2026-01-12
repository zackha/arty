<script setup lang="ts">
const { data: me } = await useFetch("/api/me");
</script>

<template>
  <section class="w-full border border-dotted">
    <header class="flex items-center justify-between border-b border-dotted bg-gray-200 p-2">
      <NuxtLink to="/" class="font-bold italic tracking-[3px]">raysdesk...</NuxtLink>
      <NuxtLink to="/profile" class="px-1 py-0.5 hover:bg-red-600 hover:text-white">
        {{ [me.first_name, me.last_name].filter(Boolean).join(" ") }}
      </NuxtLink>
    </header>

    <div class="flex h-72">
      <nav class="flex flex-col justify-between border-r border-dotted bg-gray-200 p-2">
        <div></div>
        <NuxtLink to="/settings" class="px-1 py-0.5 hover:bg-red-600 hover:text-white">{{ me.organization?.name }}</NuxtLink>
      </nav>

      <div class="flex items-center justify-center mx-auto max-w-xl">
        <slot />
      </div>
    </div>
  </section>
</template>
