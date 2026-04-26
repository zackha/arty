<script setup lang="ts">
type FilterUser = { id: string; name: string; avatarPath?: string | null; isMe?: boolean };

const props = defineProps<{
  priorities: TicketPriority[];
  creators: FilterUser[];
  assignees: FilterUser[];
  supervisedTeams: { id: string; name: string }[];
}>();

const tab = defineModel<TicketWorkspaceTab | null>("tab", { default: "all" });
const priority = defineModel<TicketPriority[]>("priority", { default: () => [] });
const unreadOnly = defineModel<boolean>("unreadOnly", { default: false });
const creatorIds = defineModel<string[]>("creatorIds", { default: () => [] });
const teamId = defineModel<string>("teamId", { default: "" });
const assigneeIds = defineModel<string[]>("assigneeIds", { default: () => [] });

const hasFilters = computed(() => priority.value.length > 0 || unreadOnly.value || creatorIds.value.length > 0 || !!teamId.value || assigneeIds.value.length > 0);

const creatorCommandItems = computed(() => props.creators.map((c) => ({ id: c.id, label: c.isMe ? `${c.name} (Ben)` : c.name, avatarPath: c.avatarPath ?? null })));

const selectedCreators = computed({
  get: () => creatorCommandItems.value.filter((i) => creatorIds.value.includes(i.id)),
  set: (items) => {
    creatorIds.value = items.map((i) => i.id);
  },
});

const assigneeCommandItems = computed(() => props.assignees.map((a) => ({ id: a.id, label: a.isMe ? `${a.name} (Ben)` : a.name, avatarPath: a.avatarPath ?? null })));

const selectedAssignees = computed({
  get: () => assigneeCommandItems.value.filter((i) => assigneeIds.value.includes(i.id)),
  set: (items) => {
    assigneeIds.value = items.map((i) => i.id);
  },
});

const priorityItems = computed(() =>
  (Object.keys(PRIORITY_META) as TicketPriority[])
    .filter((p) => props.priorities.includes(p))
    .map((p) => ({ value: p, label: PRIORITY_META[p].label, icon: PRIORITY_META[p].icon, iconClass: PRIORITY_META[p].menuIconClass.split(" ")[0] })),
);

const toggleTab = (value: TicketWorkspaceTab) => {
  tab.value = tab.value === value ? null : value;
};

const togglePriority = (p: TicketPriority) => {
  priority.value = priority.value.includes(p) ? priority.value.filter((x) => x !== p) : [...priority.value, p];
};

const clearFilters = () => {
  priority.value = [];
  unreadOnly.value = false;
  creatorIds.value = [];
  teamId.value = "";
  assigneeIds.value = [];
};
</script>

<template>
  <div class="space-y-2">
    <div class="flex items-center gap-2">
      <div class="flex min-w-0 flex-1 flex-wrap gap-1.5">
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
          <div class="w-52 py-1.5">
            <label class="flex cursor-pointer items-center justify-between gap-3 px-3 py-1.5 transition select-none hover:bg-black/5">
              <span class="text-[12px] text-black/70">Okunmayanlar</span>
              <USwitch v-model="unreadOnly" size="xs" />
            </label>

            <template v-if="priorityItems.length">
              <div class="mx-2.5 my-1 border-t border-black/8" />
              <UPopover :portal="false" :content="{ side: 'right', align: 'start', sideOffset: 8 }">
                <button type="button" class="flex w-full items-center justify-between gap-3 px-3 py-1.5 transition hover:bg-black/5">
                  <span class="text-[12px] text-black/70">Öncelik</span>
                  <div class="flex items-center gap-1">
                    <span v-if="priority.length" class="rounded-full bg-blue-500 px-1.5 py-px text-[10px] leading-none font-semibold text-white tabular-nums">{{
                      priority.length
                    }}</span>
                    <UIcon name="i-akar-icons-chevron-right" class="size-3 text-black/25" />
                  </div>
                </button>
                <template #content>
                  <div class="w-44 py-1.5">
                    <button
                      v-for="p in priorityItems"
                      :key="p.value"
                      type="button"
                      class="flex w-full items-center justify-between gap-3 px-3 py-1.5 transition hover:bg-black/5"
                      @click.stop="togglePriority(p.value)">
                      <div class="flex items-center gap-2.5">
                        <UIcon :name="p.icon" class="size-3.5 shrink-0" :class="p.iconClass" />
                        <span class="text-[12px] text-black/70">{{ p.label }}</span>
                      </div>
                      <UIcon v-if="priority.includes(p.value)" name="i-lucide-check" class="size-3 text-black/35" />
                    </button>
                  </div>
                </template>
              </UPopover>
            </template>

            <template v-if="assignees.length > 1">
              <div class="mx-2.5 my-1 border-t border-black/8" />
              <UPopover :portal="false" :content="{ side: 'right', align: 'start', sideOffset: 8 }">
                <button type="button" class="flex w-full items-center justify-between gap-3 px-3 py-1.5 transition hover:bg-black/5">
                  <span class="text-[12px] text-black/70">Sorumlu</span>
                  <div class="flex items-center gap-1">
                    <span v-if="assigneeIds.length" class="rounded-full bg-blue-500 px-1.5 py-px text-[10px] leading-none font-semibold text-white tabular-nums">{{
                      assigneeIds.length
                    }}</span>
                    <UIcon name="i-akar-icons-chevron-right" class="size-3 text-black/25" />
                  </div>
                </button>
                <template #content>
                  <UCommandPalette
                    v-model="selectedAssignees"
                    multiple
                    placeholder="Kullanıcı ara..."
                    :groups="[{ id: 'assignees', items: assigneeCommandItems }]"
                    :ui="{ input: '[&>input]:h-8 [&>input]:text-xs', item: 'items-center', itemLabel: 'text-xs', itemTrailingIcon: 'size-3' }">
                    <template #item-leading="{ item }">
                      <UiAvatar :path="item.avatarPath" :name="item.label" size="2xs" class="shrink-0" />
                    </template>
                  </UCommandPalette>
                </template>
              </UPopover>
            </template>

            <template v-if="creators.length > 1">
              <div class="mx-2.5 my-1 border-t border-black/8" />
              <UPopover :portal="false" :content="{ side: 'right', align: 'start', sideOffset: 8 }">
                <button type="button" class="flex w-full items-center justify-between gap-3 px-3 py-1.5 transition hover:bg-black/5">
                  <span class="text-[12px] text-black/70">Oluşturan</span>
                  <div class="flex items-center gap-1">
                    <span v-if="creatorIds.length" class="rounded-full bg-blue-500 px-1.5 py-px text-[10px] leading-none font-semibold text-white tabular-nums">{{
                      creatorIds.length
                    }}</span>
                    <UIcon name="i-akar-icons-chevron-right" class="size-3 text-black/25" />
                  </div>
                </button>
                <template #content>
                  <UCommandPalette
                    v-model="selectedCreators"
                    multiple
                    placeholder="Kullanıcı ara..."
                    :groups="[{ id: 'creators', items: creatorCommandItems }]"
                    :ui="{ input: '[&>input]:h-8 [&>input]:text-xs', item: 'items-center', itemLabel: 'text-xs', itemTrailingIcon: 'size-3' }">
                    <template #item-leading="{ item }">
                      <UiAvatar :path="item.avatarPath" :name="item.label" size="2xs" class="shrink-0" />
                    </template>
                  </UCommandPalette>
                </template>
              </UPopover>
            </template>

            <template v-if="supervisedTeams.length > 1">
              <div class="mx-2.5 my-1 border-t border-black/8" />
              <div class="px-3 pt-2 pb-1.5">
                <p class="text-[11px] font-medium tracking-wide text-black/30">Takım</p>
                <div class="mt-1.5 flex flex-wrap gap-1">
                  <button
                    v-for="t in supervisedTeams"
                    :key="t.id"
                    type="button"
                    class="rounded-full px-2.5 py-1 text-xs font-medium transition"
                    :class="teamId === t.id ? 'bg-zinc-800 text-white' : 'bg-black/5 text-black/50 hover:bg-black/8 hover:text-black/70'"
                    @click="teamId = teamId === t.id ? '' : t.id">
                    {{ t.name }}
                  </button>
                </div>
              </div>
            </template>

            <template v-if="hasFilters">
              <div class="mx-2.5 my-1 border-t border-black/8" />
              <button type="button" class="flex w-full items-center gap-2 px-3 py-1.5 text-[12px] text-red-400/80 transition hover:text-red-500" @click="clearFilters">
                <UiSystemIcon name="xmark" weight="medium" class="size-3.5" />
                <span>Filtreleri temizle</span>
              </button>
            </template>
          </div>
        </template>
      </UPopover>
    </div>

    <div v-if="priority.length || assigneeIds.length || creatorIds.length" class="flex flex-wrap gap-1">
      <div v-for="p in priority" :key="p" class="inline-flex items-center gap-1 rounded-full bg-black/5 px-2 py-0.5 text-xs text-black/60">
        <UIcon :name="PRIORITY_META[p].icon" class="size-3 shrink-0" :class="priorityItems.find((i) => i.value === p)?.iconClass" />
        <span>{{ PRIORITY_META[p].label }}</span>
        <button type="button" class="ml-0.5 text-black/25 transition hover:text-red-500" @click="togglePriority(p)">
          <UIcon name="i-akar-icons-cross" class="size-2.5" />
        </button>
      </div>
      <div v-for="item in selectedAssignees" :key="item.id" class="inline-flex items-center gap-1 rounded-full bg-black/5 py-0.5 pr-2 pl-0.5 text-xs text-black/60">
        <UiAvatar :path="item.avatarPath" :name="item.label" size="2xs" class="shrink-0" />
        <span>{{ item.label }}</span>
        <button type="button" class="ml-0.5 text-black/25 transition hover:text-red-500" @click="selectedAssignees = selectedAssignees.filter((i) => i.id !== item.id)">
          <UIcon name="i-akar-icons-cross" class="size-2.5" />
        </button>
      </div>
      <div v-for="item in selectedCreators" :key="item.id" class="inline-flex items-center gap-1 rounded-full bg-black/5 py-0.5 pr-2 pl-0.5 text-xs text-black/60">
        <UiAvatar :path="item.avatarPath" :name="item.label" size="2xs" class="shrink-0" />
        <span>{{ item.label }}</span>
        <button type="button" class="ml-0.5 text-black/25 transition hover:text-red-500" @click="selectedCreators = selectedCreators.filter((i) => i.id !== item.id)">
          <UIcon name="i-akar-icons-cross" class="size-2.5" />
        </button>
      </div>
    </div>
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
