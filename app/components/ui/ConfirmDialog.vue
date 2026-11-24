<script setup lang="ts">
// Every confirmation in the app, as a macOS alert: Arty's icon, the question in bold, what it means under it, then
// Cancel and the action side by side, the action red when it can't be undone (tone: danger).
// squircle-2xl! outranks the rounded-2xl app.config gives every modal: tailwind-merge doesn't know they collide.
const { state, respond } = useConfirm();

const onUpdate = (val: boolean) => {
  if (!val) respond(false);
};
</script>

<template>
  <!-- Mounted first, so without a z-index it would open beneath any modal it is asked from. State is empty right after clearNuxtState() on sign-out. -->
  <UModal
    :open="state?.open"
    :title="state?.title"
    :description="state?.description"
    :ui="{ overlay: 'z-50', content: 'z-50 max-w-75 bg-white squircle-2xl!' }"
    @update:open="onUpdate">
    <template #content>
      <section class="flex flex-col items-center px-4.5 pt-5.5 pb-4 text-center">
        <img src="/ios-icon.png" alt="" class="size-13 squircle-[0.75rem]" />
        <p class="mt-2.5 text-[0.9375rem]/5 font-semibold">{{ state.title }}</p>
        <p v-if="state.description" class="mt-1.5 text-xs text-black/50">{{ state.description }}</p>

        <div class="mt-4.5 flex w-full gap-2">
          <button type="button" class="push-button h-7 flex-1" @click="respond(false)">{{ state.cancelText || "Vazgeç" }}</button>
          <button type="button" class="push-button h-7 flex-1" :class="state.tone === 'danger' ? 'push-button-destructive' : 'push-button-default'" @click="respond(true)">
            {{ state.confirmText || "Onayla" }}
          </button>
        </div>
      </section>
    </template>
  </UModal>
</template>
