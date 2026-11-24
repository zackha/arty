<script setup lang="ts">
// The chart's corner panel for what is chosen. A person: their teams, whose tickets they see and who sees theirs (those
// get the notifications too, unless they turned them off). A team: its supervisors and members. Anyone named here can be
// chosen in turn, and the sheet to change the person or team opens from here (`open`).
const props = defineProps<{ user: WorkspaceUser | null; team: WorkspaceTeam | null }>();

const emit = defineEmits<{ open: []; close: [] }>();

const chart = inject(ORG_CHART)!;
const { teams, userMap } = useWorkspace();

const LIMIT = 18;

const usersOf = (ids: Set<string>) => [...ids].flatMap((id) => userMap.value.get(id) ?? []).sort((a, b) => personName(a).localeCompare(personName(b), "tr"));
const hasUser = (users: WorkspaceUser[]) => users.some((user) => user.auth_user_id === props.user?.auth_user_id);

const led = computed(() => teams.value.filter((team) => hasUser(team.supervisors)).map((team) => team.name));
const joined = computed(() => teams.value.filter((team) => !team.is_default && hasUser(team.members)).map((team) => team.name));

type Section = { title: string; people: WorkspaceUser[]; empty: string; accent?: boolean; note?: string };

const sections = computed<Section[]>(() => {
  if (props.user) {
    const id = props.user.auth_user_id;
    const seen = supervisedUserIds(teams.value, id);
    seen.delete(id);
    const seenBy = supervisorIdsOf(teams.value, id);
    return [
      { title: `Taleplerini gördükleri · ${seen.size}`, people: usersOf(seen), empty: "Yalnızca kendi taleplerini görür", accent: true },
      {
        title: `Onun taleplerini görenler · ${seenBy.size}`,
        people: usersOf(seenBy),
        empty: "Kimse",
        note: "Takımlarının sorumluları; bildirimlerini kapatmadıysa talepleri için bildirim de alırlar.",
      },
    ];
  }
  if (props.team) {
    return [
      { title: "Sorumlu · üyelerin taleplerini görür", people: props.team.supervisors, empty: "Sorumlusu yok: üyelerin taleplerini kimse görmüyor", accent: true },
      { title: props.team.members.length ? `Üyeler · ${props.team.members.length}` : "Üye yok", people: props.team.members, empty: "" },
    ];
  }
  return [];
});
</script>

<template>
  <div
    class="w-135 squircle-2xl bg-white/96 px-4 pt-3.5 pb-4 shadow-[0_0_0_0.5px_rgb(0_0_0/0.12),0_16px_40px_rgb(0_0_0/0.14)] backdrop-blur-xl"
    role="region"
    :aria-label="user ? personName(user) : team?.name">
    <header class="flex items-center gap-2.5">
      <UiAvatar v-if="user" :user="user" size="md" class="shrink-0" />
      <UiAvatar v-else-if="team" :name="team.name" size="md" class="shrink-0 squircle-lg! *:[corner-shape:inherit] after:[corner-shape:inherit]" />
      <div class="min-w-0 flex-1">
        <p class="truncate font-semibold">
          {{ user ? personName(user) : team?.name }}
          <span v-if="user?.description" class="font-normal text-black/50">· {{ user.description }}</span>
        </p>
        <p v-if="user" class="truncate text-xs text-black/60">
          <template v-if="led.length"><span class="font-medium text-blue-600">Sorumlu:</span> {{ led.join(", ") }}</template>
          <template v-if="led.length && joined.length"> · </template>
          <template v-if="joined.length"><span class="font-medium">Üye:</span> {{ joined.join(", ") }}</template>
          <template v-if="!led.length && !joined.length">Yalnızca varsayılan takımda</template>
        </p>
        <p v-else-if="team" class="text-xs text-black/50">
          {{ team.supervisors.length + team.members.length }} kişi<template v-if="team.is_default"> · varsayılan takım, herkes içinde</template>
        </p>
      </div>
      <button type="button" class="push-button" @click="emit('open')">{{ user ? "Kullanıcıyı aç…" : "Takımı aç…" }}</button>
      <button
        type="button"
        class="grid size-5.5 shrink-0 cursor-pointer place-items-center rounded-full bg-black/5.5 text-black/55 active:bg-black/10"
        aria-label="Seçimi kaldır"
        @click="emit('close')">
        <UiSystemIcon name="xmark" weight="semibold" class="size-2" />
      </button>
    </header>

    <section v-for="section in sections" :key="section.title" class="mt-3">
      <h3 class="text-[0.6875rem] font-semibold" :class="section.accent && team ? 'text-blue-600' : 'text-black/50'">{{ section.title }}</h3>
      <div class="mt-1.5 flex flex-wrap gap-1.25">
        <button
          v-for="person in section.people.slice(0, LIMIT)"
          :key="person.auth_user_id"
          type="button"
          class="flex h-5.5 cursor-pointer items-center gap-1.25 rounded-full ps-0.5 pe-1.75 text-[0.71875rem]"
          :class="section.accent ? 'bg-blue-500/10 text-blue-900' : 'bg-black/5 text-black/75'"
          @click="chart.focus(person.auth_user_id)">
          <UiAvatar :user="person" size="3xs" />
          {{ personName(person) }}
        </button>
        <span v-if="section.people.length > LIMIT" class="h-5.5 rounded-full bg-black/5 px-1.75 text-[0.71875rem]/5.5 text-black/55"
          >+{{ section.people.length - LIMIT }} kişi</span
        >
        <span v-if="!section.people.length && section.empty" class="text-xs text-black/45">{{ section.empty }}</span>
      </div>
      <p v-if="section.note" class="mt-1.5 text-[0.6875rem] text-black/45">{{ section.note }}</p>
    </section>
  </div>
</template>
