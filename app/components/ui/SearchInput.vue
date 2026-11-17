<script setup lang="ts">
// A list pane's search box, measured on WhatsApp's: a grey pill, white with a blue ring while typing, an X that clears it.
defineProps<{ placeholder: string }>();

const query = defineModel<string>({ default: "" });

const input = useTemplateRef("input");

const clear = () => (query.value = "");

defineExpose({ focus: (options?: FocusOptions) => input.value?.inputRef?.focus(options) });
</script>

<template>
  <UInput
    ref="input"
    v-model="query"
    :placeholder="placeholder"
    class="w-full rounded-full bg-desert-storm-50 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500 not-focus-within:hover:ring-1 not-focus-within:hover:ring-black/20"
    :ui="{ trailing: 'pe-1', leading: 'ps-4.25', base: 'py-2 ps-12 pe-12 text-sm/6 text-neutral-950 placeholder:text-black/60' }"
    size="xl"
    variant="none">
    <!-- Sizes and sub-pixel nudges measured against WhatsApp's search box: the glyphs sit off centre in their SVGs -->
    <template #leading>
      <UiSystemIcon name="magnifyingglass" weight="medium" class="size-4.5 text-black/60" />
    </template>

    <template v-if="query" #trailing>
      <div class="flex h-8 w-11 -translate-x-[0.5px] cursor-pointer items-center justify-center rounded-full text-neutral-950 hover:bg-[#f9f8f8]" @click="clear">
        <UiSystemIcon name="xmark" weight="medium" class="size-3.25 -translate-y-[0.5px]" />
      </div>
    </template>
  </UInput>
</template>
