<script setup lang="ts">
const input = defineModel<string>({ required: true });
const files = defineModel<File[]>("files", { default: [] });

defineProps<{
  disabled?: boolean;
  pending?: boolean;
}>();

const emit = defineEmits<{
  (e: "submit"): void;
}>();

const formEl = ref<HTMLElement | null>(null);

const onFiles = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const next = [...files.value];
  const seen = new Set(next.map((file) => `${file.name}-${file.size}-${file.lastModified}`));

  for (const file of Array.from(input.files ?? [])) {
    const key = `${file.name}-${file.size}-${file.lastModified}`;
    if (seen.has(key)) continue;
    seen.add(key);
    next.push(file);
  }

  files.value = next;
  input.value = "";
};

const onKeydown = (event: KeyboardEvent) => {
  if (event.key !== "Enter" || event.shiftKey || event.isComposing || !(event.target as HTMLElement | null)?.closest('[contenteditable="true"]')) return;
  event.preventDefault();
  emit("submit");
};

const expanded = computed(() => files.value.length > 0 || input.value.includes("\n"));

const focus = async () => {
  await nextTick();
  (formEl.value?.querySelector('[contenteditable="true"]') as HTMLElement | null)?.focus();
};

defineExpose({ focus });
</script>

<template>
  <form
    ref="formEl"
    class="m-3 mt-0 flex flex-col gap-2 bg-white p-1.5 shadow-md"
    :class="expanded ? 'rounded-3xl' : 'rounded-full'"
    @submit.prevent="emit('submit')"
    @keydown.capture="onKeydown">
    <div v-if="files.length" class="px-1 pt-1">
      <UiAttachmentList :items="files" @remove="files = files.filter((_, index) => index !== $event.index)" />
    </div>

    <div class="flex items-end gap-2">
      <label class="hover:bg-desert-storm-50 inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition">
        <UiSystemIcon name="plus" weight="medium" class="size-5 text-black/80" />
        <input type="file" multiple class="hidden" :disabled="disabled" @change="onFiles" />
      </label>

      <div class="min-w-0 flex-1">
        <LazyUiMarkdownEditor
          v-model="input"
          :autofocus="pending"
          :placeholder="pending ? 'İlk mesajı yaz…' : 'Mesaj yaz…'"
          :ui="{
            content: 'min-h-10',
            base: 'min-h-10 top-px max-h-56 overflow-y-auto p-0 font-medium sm:px-0 sm:py-2 [&_:is(p,h1,h2,h3,h4,h5,h6).is-empty]:before:text-black/60 [&_:is(p,h1,h2,h3,h4,h5,h6).is-empty]:before:font-normal',
          }" />
      </div>

      <Transition name="fade">
        <button
          v-if="input.trim() || files.length"
          type="submit"
          class="inline-flex size-10 cursor-pointer items-center justify-center rounded-full bg-black transition hover:scale-105 disabled:opacity-20"
          :disabled="disabled">
          <UiSystemIcon name="paperplane.fill" weight="medium" class="-ml-1 size-6 rotate-45 text-white" />
        </button>
      </Transition>
    </div>
  </form>
</template>
