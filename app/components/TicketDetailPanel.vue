<script setup lang="ts">
type Props = {
  pending: boolean;
  ticket?: unknown;
};

defineProps<Props>();
</script>

<template>
  <main class="flex-1 overflow-auto bg-black/5 bg-[radial-gradient(#00000014_1px,transparent_1px)] bg-size-[12px_12px]">
    <Transition name="page" mode="out-in">
      <div v-if="pending" key="loading">Yükleniyor...</div>
      <pre v-else key="detail" class="text-[11px] p-3 overflow-auto">{{ ticket }}</pre>
    </Transition>
  </main>
</template>
