<script setup lang="ts">
const input = defineModel<string>({ required: true });

const emit = defineEmits<{
  (e: "submit"): void;
}>();

const inputEl = ref<HTMLTextAreaElement | null>(null);

const focus = async () => {
  await nextTick();
  inputEl.value?.focus();
};

defineExpose({ focus });
</script>

<template>
  <form class="flex gap-2 border-t border-black/10 p-3" @submit.prevent="emit('submit')">
    <textarea
      ref="inputEl"
      v-model="input"
      rows="1"
      class="min-h-10 flex-1 resize-none border border-black/10 px-3 py-2 text-sm outline-none"
      placeholder="Mesaj yaz..."
      @keydown.enter.exact.prevent="emit('submit')" />
    <button class="border border-black bg-black px-4 text-sm text-white" :disabled="!input.trim()">Gonder</button>
  </form>
</template>
