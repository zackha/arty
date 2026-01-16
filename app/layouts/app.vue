<!-- app/layouts/app.vue -->
<script setup lang="ts">
const { data } = useLazyFetch("/api/me");
</script>

<template>
  <div class="flex bg-black/5 border border-black/20 border-dotted rounded-xl">
    <!-- Sidebar -->
    <AppSidebar :data="data" />

    <!-- Main -->
    <main class="flex min-w-0 flex-1 flex-col">
      <section class="flex-1 ml-0 m-3 border-dotted border-black/20 shadow-xs rounded-lg bg-[#f2f2f2]">
        <div class="mx-auto w-full max-w-3xl">
          <slot />
        </div>
      </section>
    </main>
  </div>
</template>
