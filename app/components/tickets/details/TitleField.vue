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

let timer: ReturnType<typeof setTimeout> | null = null;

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

const queueSave = () => {
  if (timer) clearTimeout(timer);
  timer = setTimeout(save, 250);
};

onBeforeUnmount(() => {
  if (timer) clearTimeout(timer);
});

useAppTitle(computed(() => (props.ticket?.title ? String(props.ticket.title) : "")));
</script>

<template>
  <div class="relative min-h-8">
    <div class="pointer-events-none space-x-2 px-14 text-2xl font-semibold tracking-tight wrap-break-word whitespace-pre-wrap">
      <span>{{ title }}</span>
      <span class="text-black/40">#{{ ticket?.number }}</span>
    </div>

    <textarea
      v-model="title"
      rows="1"
      class="absolute inset-0 resize-none overflow-hidden bg-transparent px-14 text-2xl font-semibold tracking-tight text-transparent caret-black outline-none"
      @input="queueSave"
      @focus="isFocused = true"
      @blur="
        isFocused = false;
        save();
      " />
  </div>
</template>
