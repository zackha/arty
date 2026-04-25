<script setup lang="ts">
const props = defineProps<{
  ticket?: any;
}>();

const { me } = useWorkspace();
const { update } = useTickets();

const title = ref("");
const isFocused = ref(false);
const canEdit = computed(() => Boolean(props.ticket?.created_by && [me.value?.auth_user_id, me.value?.id].includes(props.ticket.created_by)));

watchEffect(() => {
  if (!props.ticket || isFocused.value) return;
  title.value = props.ticket.title ?? "";
});

let timer: ReturnType<typeof setTimeout> | null = null;

const save = async () => {
  if (!props.ticket || !canEdit.value) return;

  const value = title.value.trim();
  if (!value) {
    title.value = props.ticket.title ?? "";
    return;
  }

  if (value === (props.ticket.title ?? "")) return;
  await update({ title: value }, props.ticket.id);
};

const queueSave = () => {
  if (!canEdit.value) return;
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
      v-if="canEdit"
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
