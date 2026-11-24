<script setup lang="ts">
// A sheet of the settings window (macOS: modal to the window, one task, then Cancel or Done), centred like the app's
// alerts: the title and its description (`description` for a richer one, `media` for a picture beside them), the
// content, and the buttons at the bottom: whatever undoes something at the start (`leading`), Cancel before the
// default action at the end (`actions`). At most 36rem tall: longer content (a big team, the release notes) scrolls
// inside, a hairline with 16pt either side setting the buttons apart. `narrow` fits a form of a field or two;
// `preventAutoFocus` opens it with nothing focused (Reka otherwise focuses the first field). squircle-2xl! outranks
// the rounded-2xl app.config gives every modal: tailwind-merge doesn't know they collide.
defineProps<{ title: string; description?: string; narrow?: boolean; preventAutoFocus?: boolean }>();

const open = defineModel<boolean>("open", { required: true });

const body = useTemplateRef("body");
const overflowing = ref(false);

// The body and its content resize as rows load and the window changes; both report once on observe
let observer: ResizeObserver | undefined;
watch(body, (element) => {
  observer?.disconnect();
  if (!element) return;
  observer = new ResizeObserver(() => (overflowing.value = element.scrollHeight > element.clientHeight + 1));
  observer.observe(element);
  observer.observe(element.firstElementChild!);
});
onBeforeUnmount(() => observer?.disconnect());

// Focus stays in the sheet, on the sheet itself rather than its first field
const focusSheet = (event: Event) => {
  event.preventDefault();
  (event.target as HTMLElement).focus();
};
</script>

<template>
  <UModal
    v-model:open="open"
    :title="title"
    :description="description"
    :content="preventAutoFocus ? { onOpenAutoFocus: focusSheet } : undefined"
    :ui="{
      content: `max-h-[min(36rem,calc(100dvh-4rem))] w-[calc(100vw-2rem)] ${narrow ? 'max-w-105' : 'max-w-125'} divide-y-0 bg-white squircle-2xl! sm:max-h-[min(36rem,calc(100dvh-4rem))]`,
    }">
    <template #content>
      <div ref="body" class="min-h-0 overflow-y-auto px-5 pt-5 pb-4">
        <div>
          <header class="flex items-center gap-3">
            <slot name="media" />
            <div class="min-w-0">
              <h2 class="text-[0.9375rem]/5 font-semibold">{{ title }}</h2>
              <p v-if="description || $slots.description" class="mt-1 text-black/50">
                <slot name="description">{{ description }}</slot>
              </p>
            </div>
          </header>
          <div class="mt-4">
            <slot />
          </div>
        </div>
      </div>

      <footer class="flex shrink-0 items-center gap-2 px-5 pb-5" :class="overflowing ? 'pt-4 shadow-[0_-1px_0_rgb(0_0_0/0.08)]' : 'pt-0'">
        <slot name="leading" />
        <div class="ml-auto flex gap-2"><slot name="actions" /></div>
      </footer>
    </template>
  </UModal>
</template>
