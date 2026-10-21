<script setup lang="ts">
const { state, respond } = useConfirm();

const onUpdate = (val: boolean) => {
  if (!val) respond(false);
};
</script>

<template>
  <!-- Mounted first, so without a z-index it would open beneath any modal it is asked from. State is empty right after clearNuxtState() on sign-out. -->
  <UModal :open="state?.open" :ui="{ overlay: 'z-50', content: 'max-w-sm z-50' }" @update:open="onUpdate">
    <template #content>
      <section class="flex flex-col gap-4 p-5">
        <header class="flex items-start justify-between gap-3">
          <p class="font-semibold">{{ state.title }}</p>
          <button
            type="button"
            class="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-black/5 text-black/40 hover:bg-black/10 hover:text-black"
            @click="respond(false)">
            <UIcon name="i-lucide-x" class="size-3.5" />
          </button>
        </header>

        <p v-if="state.description" class="text-sm text-black/60">{{ state.description }}</p>

        <div class="flex justify-end gap-2">
          <button class="button bg-black/40 px-3.5" @click="respond(false)">{{ state.cancelText || "İptal" }}</button>
          <button class="button px-3.5" :class="state.tone === 'danger' ? 'bg-red-600' : 'bg-black'" @click="respond(true)">
            {{ state.confirmText || "Onayla" }}
          </button>
        </div>
      </section>
    </template>
  </UModal>
</template>
