<script setup lang="ts">
// The chart's corner panel for what is chosen. A person: their teams, whose tickets they see and who sees theirs (their
// teams' own supervisors get the notifications too, unless they turned them off). A team: where it hangs, its
// supervisors and members. Lists show their first five until opened. Anyone and any team named here can be chosen in
// turn, and the sheet to change the person or team opens from here (`open`).
const props = defineProps<{ user: WorkspaceUser | null; team: WorkspaceTeam | null }>();

const emit = defineEmits<{ open: []; close: [] }>();

const chart = inject(ORG_CHART)!;
const { teams, userMap } = useWorkspace();

const LIMIT = 5;

const usersOf = (ids: Set<string>) => [...ids].flatMap((id) => userMap.value.get(id) ?? []).sort((a, b) => personName(a).localeCompare(personName(b), "tr"));
const has = (users: WorkspaceUser[]) => users.some((user) => user.auth_user_id === props.user?.auth_user_id);

// A person's teams by name, the default team last
const mine = computed(() =>
  props.user
    ? teams.value.filter((team) => has(team.supervisors) || has(team.members)).sort((a, b) => Number(a.is_default) - Number(b.is_default) || a.name.localeCompare(b.name, "tr"))
    : [],
);
const teamLines = computed(() =>
  [
    { label: "Sorumlu", teams: mine.value.filter((team) => has(team.supervisors)) },
    { label: "Üye", teams: mine.value.filter((team) => has(team.members)) },
  ].filter((line) => line.teams.length),
);
const hangsFrom = computed(() => (props.team ? chart.tree.value.hangsFrom(props.team.id) : null));

type Section = { key: string; title: string; people: WorkspaceUser[]; empty: string };

const sections = computed<Section[]>(() => {
  if (props.user) {
    const id = props.user.auth_user_id;
    const seen = supervisedUserIds(teams.value, id);
    seen.delete(id);
    const seenBy = supervisorIdsOf(teams.value, id);
    return [
      { key: "seen", title: `Taleplerini gördüğü · ${seen.size}`, people: usersOf(seen), empty: "Yalnızca kendi talepleri. Sorumlusu olduğu takım yok." },
      { key: "seenBy", title: `Taleplerini görenler · ${seenBy.size}`, people: usersOf(seenBy), empty: "Kimse" },
    ];
  }
  if (props.team) {
    return [
      { key: "supervisors", title: `Sorumlular · ${props.team.supervisors.length}`, people: props.team.supervisors, empty: "Sorumlu yok. Takımı açıp sorumlu ekleyebilirsin." },
      { key: "members", title: `Üyeler · ${props.team.members.length}`, people: props.team.members, empty: "Üye yok." },
    ];
  }
  return [];
});

// Opened lists close again when something else is chosen
const opened = ref(new Set<string>());
watch([() => props.user?.auth_user_id, () => props.team?.id], () => opened.value.clear());
const toggle = (key: string) => {
  if (!opened.value.delete(key)) opened.value.add(key);
};
</script>

<template>
  <div
    class="max-h-[min(40rem,calc(100%-6.25rem))] w-90 overflow-y-auto squircle-3xl bg-white/86 p-4 shadow-[0_0_0_0.5px_rgb(0_0_0/0.12),0_24px_60px_rgb(0_0_0/0.18)] backdrop-blur-2xl backdrop-saturate-180"
    role="region"
    :aria-label="user ? personName(user) : team?.name">
    <header class="flex items-center gap-3">
      <UiAvatar v-if="user" :user="user" size="2xl" class="shrink-0" />
      <UiAvatar v-else-if="team" :name="team.name" size="2xl" class="shrink-0 squircle-xl! *:[corner-shape:inherit] after:[corner-shape:inherit]" />
      <div class="min-w-0 flex-1">
        <p class="truncate text-[0.9375rem]/4.5 font-semibold tracking-[-0.01em]">{{ user ? personName(user) : team?.name }}</p>
        <p class="mt-px truncate text-xs/3.75 text-black/50">
          <template v-if="user">{{ user.description }}</template>
          <template v-else-if="team">{{ team.supervisors.length + team.members.length }} kişi<template v-if="team.is_default"> · şirketteki herkes</template></template>
        </p>
      </div>
      <button
        type="button"
        class="grid size-6 shrink-0 cursor-pointer place-items-center self-start rounded-full bg-black/6 text-black/50 hover:bg-black/8"
        aria-label="Seçimi kaldır"
        @click="emit('close')">
        <UiSystemIcon name="xmark" weight="semibold" class="size-2" />
      </button>
    </header>
    <button type="button" class="push-button mt-3 h-7.5 w-full bg-white shadow-[0_0_0_0.5px_rgb(0_0_0/0.14),0_1px_2px_rgb(0_0_0/0.06)] active:bg-black/5" @click="emit('open')">
      {{ user ? "Kullanıcıyı aç…" : "Takımı aç…" }}
    </button>

    <div v-if="teamLines.length" class="mt-3.5 rounded-xl bg-black/3.5 px-3 py-2.25 text-[0.78125rem]/4.75">
      <p v-for="line in teamLines" :key="line.label">
        <span class="me-1 text-black/50">{{ line.label }}:</span>
        <span v-for="item in line.teams" :key="item.id" class="not-last:me-1 not-last:after:content-[',']">
          <button type="button" class="cursor-pointer text-blue-600 hover:underline" @click="chart.select(item.id)">{{ item.name }}</button>
        </span>
      </p>
    </div>
    <p v-if="hangsFrom" class="mt-3 flex items-center gap-1.5 text-xs text-black/50">
      <UiSystemIcon name="arrow.turn.down.right" weight="medium" class="size-3" />
      <span class="truncate">Şemada {{ hangsFrom.team.name }} › {{ personName(hangsFrom.user) }} altında</span>
    </p>

    <section v-for="section in sections" :key="section.key" class="mt-4">
      <h3 class="ms-1 mb-1.5 text-[0.6875rem]/3.5 font-semibold text-black/45">{{ section.title }}</h3>
      <div v-if="section.people.length" class="rounded-xl bg-black/3.5 p-0.75">
        <button
          v-for="person in opened.has(section.key) ? section.people : section.people.slice(0, LIMIT)"
          :key="person.auth_user_id"
          type="button"
          class="flex h-8.5 w-full cursor-pointer items-center gap-2.25 rounded-[0.5625rem] px-2.25 text-left hover:bg-black/4"
          @click="chart.focus(person.auth_user_id)">
          <UiAvatar :user="person" size="2xs" class="size-5.5" />
          <span class="max-w-37.5 shrink-0 truncate text-[0.8125rem]">{{ personName(person) }}</span>
          <span class="min-w-0 flex-1 truncate text-xs/3.75 text-black/45">{{ person.description }}</span>
        </button>
        <button
          v-if="section.people.length > LIMIT"
          type="button"
          class="h-7.5 w-full cursor-pointer rounded-[0.5625rem] px-2.5 text-left text-[0.78125rem] text-blue-600 hover:bg-black/4"
          @click="toggle(section.key)">
          {{ opened.has(section.key) ? "Daha az göster" : `${section.people.length - LIMIT} kişi daha` }}
        </button>
      </div>
      <p v-else class="rounded-xl bg-black/3.5 px-3 py-2.5 text-[0.78125rem] text-black/50">{{ section.empty }}</p>
    </section>
    <p class="mx-1 mt-2 text-[0.6875rem]/3.75 text-black/45">
      {{
        user
          ? "Takımlarının sorumluları ve onların üstündekiler. Yeni talepleri için yalnızca takımlarının sorumluları bildirim alır, kapatmadılarsa."
          : "Sorumlular takımın ve altındaki takımların taleplerini görür."
      }}
    </p>
  </div>
</template>
