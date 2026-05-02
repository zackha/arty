<script setup lang="ts">
const props = defineProps<{
  history: Array<{ from: string; updatedAt: string; actorId: string }>;
  ticket?: any;
  createdAt?: string;
  createdById?: string;
}>();

const popoverOpen = ref(false);
const modalOpen = ref(false);
const selected = ref<{ content: string; actorId: string; date: string; label: string } | null>(null);

const allEntries = computed(() => {
  const edits = props.history.map((h) => ({
    content: h.from,
    actorId: h.actorId,
    date: h.updatedAt,
    label: "düzenlendi",
  }));

  const initialContent = props.history.length ? props.history[props.history.length - 1]!.from : "";

  const creation = {
    content: initialContent,
    actorId: props.createdById ?? "",
    date: props.createdAt ?? "",
    label: "oluşturuldu",
  };

  return [...edits, creation];
});

const open = (entry: { content: string; actorId: string; date: string; label: string }) => {
  selected.value = entry;
  modalOpen.value = true;
};

const userName = (actorId: string) => {
  const u = props.ticket?.user_map?.[actorId];
  return u ? `${u.first_name ?? ""} ${u.last_name ?? ""}`.trim() : "";
};

const userAvatar = (actorId: string) => props.ticket?.user_map?.[actorId]?.avatar_path;
</script>

<template>
  <UPopover v-model:open="popoverOpen" :content="{ side: 'bottom', align: 'start', sideOffset: 6 }" :ui="{ content: 'rounded-2xl shadow-card ring-0 overflow-hidden' }">
    <button class="cursor-pointer underline" @click="popoverOpen = true">düzenlendi</button>

    <template #content>
      <div class="max-h-60 space-y-0.5 overflow-y-auto p-1.5">
        <button
          v-for="(entry, i) in allEntries"
          :key="i"
          class="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-black/5"
          @click="open(entry)">
          <UiAvatar size="3xs" :path="userAvatar(entry.actorId)" :name="userName(entry.actorId)" />
          <p class="min-w-0 flex-1 truncate text-xs">
            <span class="font-semibold">{{ userName(entry.actorId) }}</span>
            <span class="text-black/40"> · <NuxtTime locale="tr-TR" :datetime="entry.date" relative /></span>
          </p>
        </button>
      </div>
    </template>
  </UPopover>

  <UModal v-model:open="modalOpen" :ui="{ content: 'max-w-lg' }">
    <template #content>
      <section class="space-y-4 p-5">
        <header class="flex items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <UiAvatar v-if="selected" size="sm" :path="userAvatar(selected.actorId)" :name="userName(selected.actorId)" />
            <div v-if="selected">
              <p class="text-sm leading-snug font-semibold">{{ userName(selected.actorId) }}</p>
              <p class="text-xs text-black/40">
                <NuxtTime locale="tr-TR" :datetime="selected.date" relative /> · {{ selected.label }}
              </p>
            </div>
          </div>
          <UButton icon="i-lucide-x" color="neutral" variant="ghost" aria-label="Kapat" @click="modalOpen = false" />
        </header>
        <UiMarkdown v-if="selected" :value="selected.content" class="max-h-[60vh] overflow-auto rounded-xl border border-black/10 p-4" />
      </section>
    </template>
  </UModal>
</template>
