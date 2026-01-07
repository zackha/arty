<script setup lang="ts">
const { user } = useUserSession();
</script>

<template>
  <div class="mx-auto max-w-xl px-4 my-6">
    <header class="flex items-center justify-between p-6 border">
      <NuxtLink to="/" class="font-semibold"> RaysDesk </NuxtLink>

      <nav class="flex gap-4">
        <div v-if="!user" class="flex gap-4">
          <NuxtLink to="/register">Register</NuxtLink>
          <NuxtLink to="/login">Login</NuxtLink>
        </div>
        <div v-else>
          <NuxtLink to="/profile">Profile</NuxtLink>
        </div>
      </nav>
    </header>

    <main class="py-6">
      <NuxtPage />
    </main>
  </div>
</template>
