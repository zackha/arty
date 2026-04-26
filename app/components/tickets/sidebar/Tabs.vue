<script setup lang="ts">
type FilterUser = { id: string; name: string; avatarPath?: string | null; isMe?: boolean };

defineProps<{
  priorities: TicketPriority[];
  creators: FilterUser[];
  assignees: FilterUser[];
  supervisedTeams: { id: string; name: string }[];
}>();

const tab = defineModel<TicketWorkspaceTab | null>("tab", { default: "all" });
const priority = defineModel<TicketPriority | "">("priority", { default: "" });
const unreadOnly = defineModel<boolean>("unreadOnly", { default: false });
const createdBy = defineModel<string>("createdBy", { default: "" });
const teamId = defineModel<string>("teamId", { default: "" });
const assigneeId = defineModel<string>("assigneeId", { default: "" });

const hasFilters = computed(() => !!priority.value || unreadOnly.value || !!createdBy.value || !!teamId.value || !!assigneeId.value);

const toggleTab = (value: TicketWorkspaceTab) => {
  tab.value = tab.value === value ? null : value;
};

const clearFilters = () => {
  priority.value = "";
  unreadOnly.value = false;
  createdBy.value = "";
  teamId.value = "";
  assigneeId.value = "";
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
            <span>Okunmayanlar</span>
            <USwitch v-model="unreadOnly" size="xs" />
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
                  class="rounded-full border px-2.5 py-1 text-xs font-medium transition"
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

          <template v-if="assignees.length > 1">
            <div class="mx-3 my-1.5 border-t border-black/6" />
            <div class="px-3 pb-1">
              <p class="mb-1.5 text-[11px] font-medium tracking-wide text-black/30 uppercase">Talep Sorumlusu</p>
              <div class="flex flex-wrap gap-1.5">
                <button
                  v-for="a in assignees"
                  :key="a.id"
                  type="button"
                  class="flex items-center gap-1.5 rounded-full border py-0.5 pr-2.5 pl-0.5 text-xs font-medium transition"
                  :class="
                    assigneeId === a.id
                      ? 'border-transparent bg-zinc-800 text-white ring-2 ring-zinc-400/40 ring-offset-1'
                      : 'border-black/10 text-black/60 hover:border-black/20 hover:text-black/80'
                  "
                  @click="assigneeId = assigneeId === a.id ? '' : a.id">
                  <UiAvatar :path="a.avatarPath" :name="a.name" size="2xs" class="shrink-0" />
                  <span>{{ a.name }}<span v-if="a.isMe" class="ml-1 opacity-40">(Ben)</span></span>
                </button>
              </div>
            </div>
          </template>

          <template v-if="creators.length > 1">
            <div class="mx-3 my-1.5 border-t border-black/6" />
            <div class="px-3 pb-1">
              <p class="mb-1.5 text-[11px] font-medium tracking-wide text-black/30 uppercase">Talebi Oluşturan</p>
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
                  <span>{{ c.name }}<span v-if="c.isMe" class="ml-1 opacity-40">(Ben)</span></span>
                </button>
              </div>
            </div>
          </template>

          <template v-if="supervisedTeams.length > 1">
            <div class="mx-3 my-1.5 border-t border-black/6" />
            <div class="px-3 pb-1">
              <p class="mb-1.5 text-[11px] font-medium tracking-wide text-black/30 uppercase">Takım</p>
              <div class="flex flex-wrap gap-1.5">
                <button
                  v-for="t in supervisedTeams"
                  :key="t.id"
                  type="button"
                  class="rounded-full border px-2.5 py-1 text-xs font-medium transition"
                  :class="
                    teamId === t.id
                      ? 'border-transparent bg-zinc-700 text-white ring-2 ring-zinc-400/40 ring-offset-1'
                      : 'border-black/10 text-black/50 hover:border-black/20 hover:text-black/70'
                  "
                  @click="teamId = teamId === t.id ? '' : t.id">
                  {{ t.name }}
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
