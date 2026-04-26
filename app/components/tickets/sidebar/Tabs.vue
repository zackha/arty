<script setup lang="ts">
defineProps<{
  priorities: TicketPriority[];
  creators: { id: string; name: string; avatarPath?: string | null }[];
}>();

const tab = defineModel<TicketWorkspaceTab | null>("tab", { default: "all" });
const priority = defineModel<TicketPriority | "">("priority", { default: "" });
const mineOnly = defineModel<boolean>("mineOnly", { default: false });
const unreadOnly = defineModel<boolean>("unreadOnly", { default: false });
const assignedToMe = defineModel<boolean>("assignedToMe", { default: false });
const createdBy = defineModel<string>("createdBy", { default: "" });

const hasFilters = computed(() => !!priority.value || mineOnly.value || unreadOnly.value || assignedToMe.value || !!createdBy.value);

const toggleTab = (value: TicketWorkspaceTab) => {
  tab.value = tab.value === value ? null : value;
};

const clearFilters = () => {
  priority.value = "";
  mineOnly.value = false;
  unreadOnly.value = false;
  assignedToMe.value = false;
  createdBy.value = "";
};
</script>

<template>
  <div class="flex items-center gap-2">
    <div class="flex min-w-0 flex-1 flex-wrap gap-2">
      <div
        v-for="(item, key) in STATUS_META"
        :key="key"
        class="status-tab button px-2"
        :class="`${item.tab} ${tab === key ? 'is-active' : ''}`"
        @click="toggleTab(key as TicketWorkspaceTab)">
        <UiSystemIcon :name="item.icon" weight="medium" class="size-4" />
        <span class="tab-label">
          <span class="flex pr-1 pl-1.5">{{ item.label }}</span>
        </span>
      </div>
    </div>

    <UPopover :content="{ side: 'bottom', align: 'end', sideOffset: 6 }">
      <button type="button" class="button shrink-0 px-1.5" :class="hasFilters ? 'bg-emerald-600' : 'text-black!'">
        <UiSystemIcon name="slider.horizontal.3" weight="medium" class="m-0.5 size-4" />
      </button>

      <template #content>
        <div class="w-60 py-1.5">
          <label class="flex cursor-pointer items-center justify-between px-3 py-2 text-sm text-black/65 transition select-none hover:bg-black/3">
            <span>Benim taleplerim</span>
            <USwitch v-model="mineOnly" size="xs" />
          </label>
          <label class="flex cursor-pointer items-center justify-between px-3 py-2 text-sm text-black/65 transition select-none hover:bg-black/3">
            <span>Okunmayanlar</span>
            <USwitch v-model="unreadOnly" size="xs" />
          </label>
          <label class="flex cursor-pointer items-center justify-between px-3 py-2 text-sm text-black/65 transition select-none hover:bg-black/3">
            <span>Bana atananlar</span>
            <USwitch v-model="assignedToMe" size="xs" />
          </label>

          <template v-if="priorities.length">
            <div class="mx-3 my-1.5 border-t border-black/6" />
            <div class="px-3 pb-1">
              <p class="mb-1.5 text-[11px] font-medium tracking-wide text-black/30 uppercase">Öncelik</p>
              <div class="flex flex-wrap gap-1.5">
                <button
                  v-for="p in priorities"
                  :key="p"
                  type="button"
                  class="flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition"
                  :class="
                    priority === p
                      ? `${PRIORITY_META[p].tone} border-transparent ring-2 ring-current/30 ring-offset-1`
                      : 'border-black/10 text-black/50 hover:border-black/20 hover:text-black/70'
                  "
                  @click="priority = priority === p ? '' : p">
                  {{ PRIORITY_META[p].label }}
                </button>
              </div>
            </div>
          </template>

          <template v-if="creators.length > 1">
            <div class="mx-3 my-1.5 border-t border-black/6" />
            <div class="px-3 pb-1">
              <p class="mb-1.5 text-[11px] font-medium tracking-wide text-black/30 uppercase">Talep eden</p>
              <div class="flex flex-wrap gap-1.5">
                <button
                  v-for="c in creators"
                  :key="c.id"
                  type="button"
                  class="flex items-center gap-1.5 rounded-full border py-0.5 pr-2.5 pl-0.5 text-xs font-medium transition"
                  :class="
                    createdBy === c.id
                      ? 'border-transparent bg-zinc-800 text-white ring-2 ring-zinc-400/40 ring-offset-1'
                      : 'border-black/10 text-black/60 hover:border-black/20 hover:text-black/80'
                  "
                  @click="createdBy = createdBy === c.id ? '' : c.id">
                  <UiAvatar :path="c.avatarPath" :name="c.name" size="2xs" class="shrink-0" />
                  <span>{{ c.name }}</span>
                </button>
              </div>
            </div>
          </template>

          <template v-if="hasFilters">
            <div class="mx-3 my-1.5 border-t border-black/6" />
            <button type="button" class="flex w-full items-center gap-2 px-3 py-1.5 text-sm text-black/35 transition hover:text-red-500" @click="clearFilters">
              <UiSystemIcon name="xmark" weight="medium" class="size-3.5" />
              Filtreleri sıfırla
            </button>
          </template>
        </div>
      </template>
    </UPopover>
  </div>
</template>

<style scoped>
.status-tab .tab-label {
  max-width: 0;
  opacity: 0;
  overflow: hidden;
  white-space: nowrap;
  transition:
    max-width 0.25s ease,
    opacity 0.2s ease,
    margin-left 0.25s ease;
}

.status-tab.is-active .tab-label {
  max-width: 120px;
  opacity: 1;
}
</style>
