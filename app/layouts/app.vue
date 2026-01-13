<script setup lang="ts">
const { data } = useLazyFetch("/api/me", {
  default: () => null,
});
</script>

<template>
  <div class="flex border border-dotted border-black/30">
    <!-- Sidebar -->
    <AppSidebar :organization="data.organization" />

    <!-- Main -->
    <main class="flex min-w-0 flex-1 flex-col">
      <!-- Header -->
      <AppHeader :user="data" />

      <!-- Page -->
      <section class="flex-1">
        <div class="mx-auto w-full max-w-3xl">
          <slot />
        </div>
      </section>
    </main>
  </div>
</template>
