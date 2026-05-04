<script setup lang="ts">
type FilterUser = { id: string; name: string; avatarPath?: string | null; isMe?: boolean };

const props = defineProps<{
  priorities: TicketPriority[];
  creators: FilterUser[];
  assignees: FilterUser[];
  supervisedTeams: { id: string; name: string }[];
}>();

const statuses = defineModel<TicketStatus[]>("statuses", { default: () => [] });
const priority = defineModel<TicketPriority[]>("priority", { default: () => [] });
const creatorIds = defineModel<string[]>("creatorIds", { default: () => [] });
const teamIds = defineModel<string[]>("teamIds", { default: () => [] });
const assigneeIds = defineModel<string[]>("assigneeIds", { default: () => [] });
const activeGroups = defineModel<number[] | null>("activeGroups", { default: null });

const hasFilters = computed(
  () => statuses.value.length > 0 || priority.value.length > 0 || creatorIds.value.length > 0 || teamIds.value.length > 0 || assigneeIds.value.length > 0,
);

const statusItems = computed(() =>
  (Object.keys(STATUS_META) as TicketWorkspaceTab[])
    .filter((s) => s !== "all")
    .map((s) => ({ value: s as TicketStatus, label: STATUS_META[s].label, icon: STATUS_META[s].icon, iconClass: STATUS_META[s].menuIconClass.split(" ")[0] })),
);

const selectedStatusItems = computed(() => statusItems.value.filter((s) => statuses.value.includes(s.value)));

const priorityItems = computed(() =>
  (Object.keys(PRIORITY_META) as TicketPriority[])
    .filter((p) => props.priorities.includes(p))
    .map((p) => ({ value: p, label: PRIORITY_META[p].label, icon: PRIORITY_META[p].icon, iconClass: PRIORITY_META[p].menuIconClass.split(" ")[0] })),
);

const creatorCommandItems = computed(() => props.creators.map((c) => ({ id: c.id, label: c.isMe ? `${c.name} (Ben)` : c.name, avatarPath: c.avatarPath ?? null })));
const assigneeCommandItems = computed(() => props.assignees.map((a) => ({ id: a.id, label: a.isMe ? `${a.name} (Ben)` : a.name, avatarPath: a.avatarPath ?? null })));
const teamCommandItems = computed(() => props.supervisedTeams.map((t) => ({ id: t.id, label: t.name })));

const selectedCreators = computed({
  get: () => creatorCommandItems.value.filter((i) => creatorIds.value.includes(i.id)),
  set: (items) => (creatorIds.value = items.map((i) => i.id)),
});

const selectedTeams = computed({
  get: () => teamCommandItems.value.filter((i) => teamIds.value.includes(i.id)),
  set: (items) => (teamIds.value = items.map((i) => i.id)),
});

const selectedAssignees = computed({
  get: () => assigneeCommandItems.value.filter((i) => assigneeIds.value.includes(i.id)),
  set: (items) => (assigneeIds.value = items.map((i) => i.id)),
});

const toggleStatus = (s: TicketStatus) => {
  statuses.value = statuses.value.includes(s) ? statuses.value.filter((x) => x !== s) : [...statuses.value, s];
};

const togglePriority = (p: TicketPriority) => {
  priority.value = priority.value.includes(p) ? priority.value.filter((x) => x !== p) : [...priority.value, p];
};

const clearFilters = () => {
  statuses.value = [];
  priority.value = [];
  creatorIds.value = [];
  teamIds.value = [];
  assigneeIds.value = [];
};

const clearAll = () => {
  clearFilters();
  activeGroups.value = null;
};

const setGroupFilter = (groups: number[]) => {
  activeGroups.value = activeGroups.value?.toString() === groups.toString() ? null : groups;
};
</script>

<template>
  <div class="space-y-2">
    <div class="flex items-center gap-2">
      <button
        type="button"
        class="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 font-bold ring-1 ring-black/15 transition ring-inset"
        :class="!hasFilters && !activeGroups ? 'bg-desert-storm-50 text-black/70' : 'hover:bg-desert-storm-50 text-black/55'"
        @click="(hasFilters || activeGroups) && clearAll()">
        Tümü
      </button>

      <button
        type="button"
        class="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 font-bold ring-1 ring-black/15 transition ring-inset"
        :class="activeGroups?.toString() === '2,3,5' ? 'bg-desert-storm-50 text-black/70' : 'hover:bg-desert-storm-50 text-black/55'"
        @click="setGroupFilter([2, 3, 5])">
        Bana
      </button>

      <button
        type="button"
        class="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 font-bold ring-1 ring-black/15 transition ring-inset"
        :class="activeGroups?.toString() === '1,4' ? 'bg-desert-storm-50 text-black/70' : 'hover:bg-desert-storm-50 text-black/55'"
        @click="setGroupFilter([1, 4])">
        Açtıklarım
      </button>

      <button
        v-if="supervisedTeams.length"
        type="button"
        class="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 font-bold ring-1 ring-black/15 transition ring-inset"
        :class="activeGroups?.toString() === '6' ? 'bg-desert-storm-50 text-black/70' : 'hover:bg-desert-storm-50 text-black/55'"
        @click="setGroupFilter([6])">
        Ekibim
      </button>

      <UPopover :content="{ side: 'bottom', align: 'start', sideOffset: 8 }" :ui="{ content: 'rounded-2xl shadow-card overflow-hidden ring-0' }">
        <button
          type="button"
          class="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1.5 font-bold ring-1 ring-black/15 ring-inset"
          :class="hasFilters ? 'bg-desert-storm-50 text-black/70' : 'hover:bg-desert-storm-50 text-black/55'"
          :aria-label="hasFilters ? 'Aktif filtreleri aç' : 'Filtreleri aç'">
          <UIcon name="i-akar-icons-sort" class="size-3.5" />
          <span>Filtre</span>
        </button>

        <template #content>
          <div class="w-53 p-1.5 font-medium">
            <!-- Talep durumu -->
            <UPopover :portal="false" :content="{ side: 'right', align: 'start', sideOffset: 12 }" :ui="{ content: 'rounded-xl shadow-card overflow-hidden ring-0' }">
              <button
                type="button"
                class="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-2 py-2.5 transition hover:bg-black/5 data-[state=open]:bg-black/5">
                <div class="flex items-center gap-2">
                  <UiSystemIcon name="smallcircle.filled.circle" weight="medium" class="size-3.5 shrink-0 text-black" />
                  <span>Talep durumu</span>
                </div>
                <div class="flex items-center gap-1">
                  <span
                    v-if="statuses.length"
                    class="flex size-4 items-center justify-center rounded-full bg-blue-500 text-[10px] leading-none font-semibold text-white tabular-nums"
                    >{{ statuses.length }}</span
                  >
                  <UiSystemIcon name="chevron.right" weight="bold" class="size-3 text-black/50" />
                </div>
              </button>
              <template #content>
                <div class="w-40 p-1.5">
                  <button
                    v-for="s in statusItems"
                    :key="s.value"
                    type="button"
                    class="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-2 py-1.5 transition hover:bg-black/5"
                    @click.stop="toggleStatus(s.value)">
                    <div class="flex items-center gap-2.5">
                      <UiSystemIcon :name="s.icon" weight="medium" class="size-3.5 shrink-0" :class="s.iconClass" />
                      <span>{{ s.label }}</span>
                    </div>
                    <UIcon v-if="statuses.includes(s.value)" name="i-akar-icons-circle-check-fill" class="size-3.5 text-blue-500" />
                  </button>
                </div>
              </template>
            </UPopover>

            <!-- Öncelik -->
            <template v-if="priorityItems.length">
              <UPopover :portal="false" :content="{ side: 'right', align: 'start', sideOffset: 12 }" :ui="{ content: 'rounded-xl shadow-card overflow-hidden ring-0' }">
                <button
                  type="button"
                  class="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-2 py-2.5 transition hover:bg-black/5 data-[state=open]:bg-black/5">
                  <div class="flex items-center gap-2">
                    <UIcon name="i-akar-icons-flag" class="size-3.5 shrink-0 text-black" />
                    <span>Öncelik durumu</span>
                  </div>
                  <div class="flex items-center gap-1">
                    <span
                      v-if="priority.length"
                      class="flex size-4 items-center justify-center rounded-full bg-blue-500 text-[10px] leading-none font-semibold text-white tabular-nums"
                      >{{ priority.length }}</span
                    >
                    <UiSystemIcon name="chevron.right" weight="bold" class="size-3 text-black/50" />
                  </div>
                </button>
                <template #content>
                  <div class="w-34 p-1.5">
                    <button
                      v-for="p in priorityItems"
                      :key="p.value"
                      type="button"
                      class="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-2 py-1.5 transition hover:bg-black/5"
                      @click.stop="togglePriority(p.value)">
                      <div class="flex items-center gap-2.5">
                        <UIcon :name="p.icon" class="size-3.5 shrink-0" :class="p.iconClass" />
                        <span>{{ p.label }}</span>
                      </div>
                      <UIcon v-if="priority.includes(p.value)" name="i-akar-icons-circle-check-fill" class="size-3.5 text-blue-500" />
                    </button>
                  </div>
                </template>
              </UPopover>
            </template>

            <!-- Sorumlu -->
            <template v-if="assignees.length > 1">
              <UPopover :portal="false" :content="{ side: 'right', align: 'start', sideOffset: 12 }" :ui="{ content: 'rounded-xl shadow-card overflow-hidden ring-0' }">
                <button
                  type="button"
                  class="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-2 py-2.5 transition hover:bg-black/5 data-[state=open]:bg-black/5">
                  <div class="flex items-center gap-2">
                    <UIcon name="i-akar-icons-person" class="size-3.5 shrink-0 text-black" />
                    <span>Talep sorumlusu</span>
                  </div>
                  <div class="flex items-center gap-1">
                    <span
                      v-if="assigneeIds.length"
                      class="flex size-4 items-center justify-center rounded-full bg-blue-500 text-[10px] leading-none font-semibold text-white tabular-nums"
                      >{{ assigneeIds.length }}</span
                    >
                    <UiSystemIcon name="chevron.right" weight="bold" class="size-3 text-black/50" />
                  </div>
                </button>
                <template #content>
                  <UCommandPalette
                    v-model="selectedAssignees"
                    multiple
                    selected-icon="i-akar-icons-circle-check-fill"
                    placeholder="Kullanıcı ara..."
                    :input="{ ui: { leading: 'hidden', base: 'ps-2.5' } }"
                    :groups="[{ id: 'assignees', items: assigneeCommandItems }]"
                    :ui="{ input: '[&>input]:h-8', item: 'items-center p-2', itemTrailingIcon: 'size-3.5 text-blue-500' }">
                    <template #item-leading="{ item }">
                      <UiAvatar :path="item.avatarPath" :name="item.label" size="2xs" class="shrink-0" />
                    </template>
                  </UCommandPalette>
                </template>
              </UPopover>
            </template>

            <!-- Oluşturan -->
            <template v-if="creators.length > 1">
              <UPopover :portal="false" :content="{ side: 'right', align: 'start', sideOffset: 12 }" :ui="{ content: 'rounded-xl shadow-card overflow-hidden ring-0' }">
                <button
                  type="button"
                  class="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-2 py-2.5 transition hover:bg-black/5 data-[state=open]:bg-black/5">
                  <div class="flex items-center gap-2">
                    <UIcon name="i-akar-icons-pencil" class="size-3.5 shrink-0 text-black" />
                    <span>Talep oluşturan</span>
                  </div>
                  <div class="flex items-center gap-1">
                    <span
                      v-if="creatorIds.length"
                      class="flex size-4 items-center justify-center rounded-full bg-blue-500 text-[10px] leading-none font-semibold text-white tabular-nums"
                      >{{ creatorIds.length }}</span
                    >
                    <UiSystemIcon name="chevron.right" weight="bold" class="size-3 text-black/50" />
                  </div>
                </button>
                <template #content>
                  <UCommandPalette
                    v-model="selectedCreators"
                    multiple
                    selected-icon="i-akar-icons-circle-check-fill"
                    placeholder="Kullanıcı ara..."
                    :input="{ ui: { leading: 'hidden', base: 'ps-2.5' } }"
                    :groups="[{ id: 'creators', items: creatorCommandItems }]"
                    :ui="{ input: '[&>input]:h-8', item: 'items-center p-2', itemTrailingIcon: 'size-3.5 text-blue-500' }">
                    <template #item-leading="{ item }">
                      <UiAvatar :path="item.avatarPath" :name="item.label" size="2xs" class="shrink-0" />
                    </template>
                  </UCommandPalette>
                </template>
              </UPopover>
            </template>

            <!-- Takım -->
            <template v-if="supervisedTeams.length > 1">
              <UPopover :portal="false" :content="{ side: 'right', align: 'start', sideOffset: 12 }" :ui="{ content: 'rounded-xl shadow-card overflow-hidden ring-0' }">
                <button
                  type="button"
                  class="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-2 py-2.5 transition hover:bg-black/5 data-[state=open]:bg-black/5">
                  <div class="flex items-center gap-2">
                    <UIcon name="i-akar-icons-people-group" class="size-3.5 shrink-0 text-black" />
                    <span>Sorumlu takım</span>
                  </div>
                  <div class="flex items-center gap-1">
                    <span
                      v-if="teamIds.length"
                      class="flex size-4 items-center justify-center rounded-full bg-blue-500 text-[10px] leading-none font-semibold text-white tabular-nums"
                      >{{ teamIds.length }}</span
                    >
                    <UiSystemIcon name="chevron.right" weight="bold" class="size-3 text-black/50" />
                  </div>
                </button>
                <template #content>
                  <UCommandPalette
                    v-model="selectedTeams"
                    multiple
                    selected-icon="i-akar-icons-circle-check-fill"
                    placeholder="Takım ara..."
                    :input="{ ui: { leading: 'hidden', base: 'ps-2.5' } }"
                    :groups="[{ id: 'teams', items: teamCommandItems }]"
                    :ui="{ input: '[&>input]:h-8', item: 'items-center p-2', itemTrailingIcon: 'size-3.5 text-blue-500' }" />
                </template>
              </UPopover>
            </template>
          </div>

          <template v-if="hasFilters">
            <button
              type="button"
              class="flex w-full cursor-pointer items-center gap-2 border-t border-black/8 px-4 py-3 font-medium text-red-500 transition hover:text-red-400"
              @click="clearFilters">
              <UIcon name="i-akar-icons-circle-x-fill" class="-mt-px size-3.5" />
              <span>Filtreleri temizle</span>
            </button>
          </template>
        </template>
      </UPopover>
    </div>

    <div v-if="hasFilters" class="flex flex-wrap items-center gap-1.5 pt-0.5">
      <button
        v-for="s in selectedStatusItems"
        :key="s.value"
        type="button"
        class="group inline-flex h-6 max-w-full cursor-pointer items-center gap-1.5 rounded-full bg-black/5 py-0.5 pr-1.5 pl-2 text-[11px] leading-3.5 font-medium text-black/60 transition hover:bg-black/8 hover:text-black/75 focus-visible:ring-2 focus-visible:ring-black/10 focus-visible:outline-none"
        @click="toggleStatus(s.value)">
        <UiSystemIcon :name="s.icon" weight="medium" class="size-3 shrink-0" :class="s.iconClass" />
        <span class="shrink-0 text-black/35 transition group-hover:text-black/45">Durum</span>
        <span class="min-w-0 truncate">{{ s.label }}</span>
        <span class="flex size-4 shrink-0 items-center justify-center rounded-full text-black/25 transition group-hover:bg-black/8 group-hover:text-black/45">
          <UIcon name="i-akar-icons-cross" class="size-2.5" />
        </span>
      </button>

      <button
        v-for="p in priority"
        :key="p"
        type="button"
        class="group inline-flex h-6 max-w-full cursor-pointer items-center gap-1.5 rounded-full bg-black/5 py-0.5 pr-1.5 pl-2 text-[11px] leading-3.5 font-medium text-black/60 transition hover:bg-black/8 hover:text-black/75 focus-visible:ring-2 focus-visible:ring-black/10 focus-visible:outline-none"
        @click="togglePriority(p)">
        <UIcon :name="PRIORITY_META[p].icon" class="size-3 shrink-0" :class="priorityItems.find((i) => i.value === p)?.iconClass" />
        <span class="shrink-0 text-black/35 transition group-hover:text-black/45">Öncelik</span>
        <span class="min-w-0 truncate">{{ PRIORITY_META[p].label }}</span>
        <span class="flex size-4 shrink-0 items-center justify-center rounded-full text-black/25 transition group-hover:bg-black/8 group-hover:text-black/45">
          <UIcon name="i-akar-icons-cross" class="size-2.5" />
        </span>
      </button>

      <button
        v-for="item in selectedAssignees"
        :key="item.id"
        type="button"
        class="group inline-flex h-6 max-w-full cursor-pointer items-center gap-1.5 rounded-full bg-black/5 py-0.5 pr-1.5 pl-1 text-[11px] leading-3.5 font-medium text-black/60 transition hover:bg-black/8 hover:text-black/75 focus-visible:ring-2 focus-visible:ring-black/10 focus-visible:outline-none"
        @click="selectedAssignees = selectedAssignees.filter((i) => i.id !== item.id)">
        <UiAvatar :path="item.avatarPath" :name="item.label" size="2xs" class="shrink-0" />
        <span class="shrink-0 text-black/35 transition group-hover:text-black/45">Sorumlu</span>
        <span class="max-w-28 min-w-0 truncate text-black/65">{{ item.label }}</span>
        <span class="flex size-4 shrink-0 items-center justify-center rounded-full text-black/25 transition group-hover:bg-black/8 group-hover:text-black/45">
          <UIcon name="i-akar-icons-cross" class="size-2.5" />
        </span>
      </button>

      <button
        v-for="item in selectedCreators"
        :key="item.id"
        type="button"
        class="group inline-flex h-6 max-w-full cursor-pointer items-center gap-1.5 rounded-full bg-black/5 py-0.5 pr-1.5 pl-1 text-[11px] leading-3.5 font-medium text-black/60 transition hover:bg-black/8 hover:text-black/75 focus-visible:ring-2 focus-visible:ring-black/10 focus-visible:outline-none"
        @click="selectedCreators = selectedCreators.filter((i) => i.id !== item.id)">
        <UiAvatar :path="item.avatarPath" :name="item.label" size="2xs" class="shrink-0" />
        <span class="shrink-0 text-black/35 transition group-hover:text-black/45">Oluşturan</span>
        <span class="max-w-28 min-w-0 truncate text-black/65">{{ item.label }}</span>
        <span class="flex size-4 shrink-0 items-center justify-center rounded-full text-black/25 transition group-hover:bg-black/8 group-hover:text-black/45">
          <UIcon name="i-akar-icons-cross" class="size-2.5" />
        </span>
      </button>

      <button
        v-for="item in selectedTeams"
        :key="item.id"
        type="button"
        class="group inline-flex h-6 max-w-full cursor-pointer items-center gap-1.5 rounded-full bg-black/5 py-0.5 pr-1.5 pl-2 text-[11px] leading-3.5 font-medium text-black/60 transition hover:bg-black/8 hover:text-black/75 focus-visible:ring-2 focus-visible:ring-black/10 focus-visible:outline-none"
        @click="selectedTeams = selectedTeams.filter((i) => i.id !== item.id)">
        <UIcon name="i-akar-icons-people-group" class="size-3 shrink-0 text-black/35" />
        <span class="shrink-0 text-black/35 transition group-hover:text-black/45">Takım</span>
        <span class="max-w-32 min-w-0 truncate text-black/65">{{ item.label }}</span>
        <span class="flex size-4 shrink-0 items-center justify-center rounded-full text-black/25 transition group-hover:bg-black/8 group-hover:text-black/45">
          <UIcon name="i-akar-icons-cross" class="size-2.5" />
        </span>
      </button>
    </div>
  </div>
</template>
