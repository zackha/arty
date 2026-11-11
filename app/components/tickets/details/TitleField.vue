<script setup lang="ts">
const props = defineProps<{
  ticket?: any;
}>();

const { update, patchActive, refreshActiveDetail } = useTickets();

const title = ref("");
const isFocused = ref(false);

watchEffect(() => {
  if (!props.ticket || isFocused.value) return;
  title.value = props.ticket.title ?? "";
});

// Saved when the field is left; an empty title goes back to the saved one.
const save = async () => {
  if (!props.ticket) return;

  const value = title.value.trim();
  if (!value) {
    title.value = props.ticket.title ?? "";
    return;
  }

  if (value === (props.ticket.title ?? "")) return;
  patchActive({ title: value });
  try {
    await update({ title: value }, props.ticket.id);
  } catch {
    push.error("Başlık güncellenemedi");
    await refreshActiveDetail();
  }
};

// Enter saves, Escape drops the edit; both leave the field.
const onKeydown = (e: KeyboardEvent) => {
  if (e.isComposing || (e.key !== "Enter" && e.key !== "Escape")) return;
  e.preventDefault();
  if (e.key === "Escape") title.value = props.ticket?.title ?? "";
  (e.target as HTMLTextAreaElement).blur();
};

useAppTitle(computed(() => (props.ticket?.title ? String(props.ticket.title) : "")));
</script>

<template>
  <!-- The text shows through a transparent textarea laid over it, so the field wraps and grows like the heading.
       -ml-px sets the first letter's side bearing on the chips' edge. The field hugs the title, up to the full width. -->
  <div
    class="relative -mx-2 w-fit max-w-[calc(100%+1rem)] rounded-[0.625rem] focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-500/20 focus-within:outline focus-within:outline-blue-500 hover:not-focus-within:bg-black/4">
    <div class="pointer-events-none -ml-px px-2 py-0.5 text-2xl/7.5 font-semibold tracking-[-0.02em] wrap-break-word whitespace-pre-wrap">
      <span>{{ title }}</span>
      <span class="text-black/40"> #{{ ticket?.number }}</span>
    </div>

    <textarea
      v-model="title"
      rows="1"
      aria-label="Talep başlığı"
      class="absolute inset-0 -ml-px resize-none overflow-hidden bg-transparent px-2 py-0.5 text-2xl/7.5 font-semibold tracking-[-0.02em] text-transparent caret-black outline-none"
      @keydown="onKeydown"
      @focus="isFocused = true"
      @blur="
        isFocused = false;
        save();
      " />
  </div>
</template>
