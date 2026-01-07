<script setup lang="ts">
const { user } = useUserSession();
</script>

<template>
  <div class="mx-auto max-w-xl px-4 my-6">
    <header class="flex items-center justify-between p-6 border border-dotted">
      <NuxtLink to="/" class="font-bold tracking-[3px] italic"> raysdesk... </NuxtLink>

      <nav class="flex space-x-2">
        <NuxtLink to="/register" class="p-0.5 px-1 hover:bg-red-600 hover:text-white" active-class="bg-red-600 text-white ">Kayıt ol</NuxtLink>
        <NuxtLink to="/login" class="p-0.5 px-1 hover:bg-red-600 hover:text-white" active-class="bg-red-600 text-white ">Giriş yap</NuxtLink>
        <NuxtLink to="/profile" class="p-0.5 px-1 hover:bg-red-600 hover:text-white" active-class="bg-red-600 text-white ">Rays Giyim</NuxtLink>
      </nav>
    </header>

    <main class="border border-dotted border-t-0 p-6">
      <NuxtPage />
    </main>
  </div>
</template>
