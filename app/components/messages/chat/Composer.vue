<script setup lang="ts">
const input = defineModel<string>({ required: true });

defineProps<{
  disabled?: boolean;
  pending?: boolean;
}>();

const emit = defineEmits<{
  (e: "submit"): void;
}>();

const formEl = ref<HTMLElement | null>(null);

const focus = async () => {
  await nextTick();
  formEl.value?.querySelector("textarea")?.focus();
};

defineExpose({ focus });
</script>

<template>
  <form ref="formEl" class="m-3 mt-0 flex items-center justify-between gap-2 rounded-full bg-white p-1.5 shadow-md" @submit.prevent="emit('submit')">
    <UTextarea
      v-model="input"
      autoresize
      :rows="1"
      size="xl"
      variant="none"
      class="flex-1 font-medium"
      :disabled="disabled"
      :placeholder="pending ? 'İlk mesajı yaz…' : 'Mesaj yaz…'"
      :ui="{ base: 'placeholder:text-black/70 placeholder:font-light' }"
      @keydown.enter.exact.prevent="emit('submit')" />

    <Transition name="fade">
      <button
        v-if="input.trim()"
        type="submit"
        class="inline-flex size-10 cursor-pointer items-center justify-center rounded-full bg-black transition hover:scale-105 disabled:opacity-20"
        :disabled="disabled">
        <UiSystemIcon name="paperplane.fill" weight="medium" class="-ml-1 size-6 rotate-45 text-white" />
      </button>
    </Transition>
  </form>
</template>
