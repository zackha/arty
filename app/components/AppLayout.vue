<script setup lang="ts">
const { me, ensure } = useWorkspace();
await ensure();
</script>
<template>
  <div class="flex bg-black/5 h-screen">
    <AppSidebar :data="me || undefined" />
    <main class="flex min-w-0 flex-1 flex-col">
      <slot />
    </main>
  </div>
</template>
