<script setup lang="ts">
defineProps<{
  hasTickets: boolean;
  priorities: TicketPriority[];
}>();

const priority = defineModel<TicketPriority | "">("priority", { default: "" });
const mineOnly = defineModel<boolean>("mineOnly", { default: false });

const ticketCreateOpen = useState<boolean>("ticket-create-open", () => false);

const hasFilters = computed(() => Boolean(priority.value) || mineOnly.value);
const openTicketModal = () => (ticketCreateOpen.value = true);
const clearFilters = () => ((priority.value = ""), (mineOnly.value = false));
const runtimeLabel = useRuntimeLabel();
</script>

<template>
  <div class="mb-3 flex items-center justify-between gap-2">
    <div class="text-[22px] font-semibold tracking-tighter">{{ runtimeLabel }}</div>

    <div class="flex gap-2">
      <button
        type="button"
        class="hover:bg-desert-storm-50 inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition"
        @click="openTicketModal">
        <UiSystemIcon name="plus.circle" weight="medium" class="size-6 text-black" />
      </button>

      <div v-if="hasTickets" class="relative">
        <UPopover :content="{ side: 'bottom', align: 'end', sideOffset: 6 }">
          <button
            type="button"
            class="hover:bg-desert-storm-50 inline-flex size-10 shrink-0 rotate-90 cursor-pointer items-center justify-center rounded-full transition"
            :class="hasFilters ? 'bg-emerald-600 text-white' : ''">
            <UiSystemIcon name="ellipsis" weight="medium" class="size-5 text-black" />
          </button>

          <template #content>
            <div class="min-w-44 space-y-2 p-2">
              <div class="flex items-center justify-between px-1">
                <span class="text-black/40 uppercase">Öncelik</span>

                <select v-model="priority" class="rounded border border-black/10 px-1.5 py-0.5">
                  <option value="">Hepsi</option>
                  <option v-for="item in priorities" :key="item" :value="item">{{ PRIORITY_META[item].label }}</option>
                </select>
              </div>

              <label class="flex cursor-pointer items-center justify-between px-2 py-1">
                <span>Benim taleplerim</span>
                <USwitch v-model="mineOnly" size="xs" />
              </label>
            </div>
          </template>
        </UPopover>

        <button
          v-if="hasFilters"
          type="button"
          class="absolute -top-1 -right-1 inline-flex items-center justify-center rounded-full bg-white text-red-600 hover:text-red-400"
          @click="clearFilters">
          <UIcon name="i-akar-icons-circle-x-fill" class="size-3" />
        </button>
      </div>
    </div>
  </div>
</template>
