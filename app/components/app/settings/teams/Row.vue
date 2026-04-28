<script setup lang="ts">
const props = defineProps<{
  team: WorkspaceTeam;
}>();

defineEmits<{
  (e: "select", team: WorkspaceTeam): void;
}>();

const allMembers = computed(() => [...props.team.supervisors, ...props.team.members]);
const visibleMembers = computed(() => allMembers.value.slice(0, 7));
const extraCount = computed(() => Math.max(0, allMembers.value.length - 5));
</script>

<template>
  <button type="button" class="grid w-full cursor-pointer grid-cols-[2.2fr_1.4fr] items-center px-4 py-3.5 text-left transition hover:bg-black/3" @click="$emit('select', team)">
    <!-- Left: initial + name + supervisors -->
    <div class="flex min-w-0 items-center gap-3">
      <div class="flex size-8 shrink-0 items-center justify-center rounded-md border border-black/5 bg-black/10 text-xs font-semibold text-black/60">
        {{ team.name[0]?.toUpperCase() }}
      </div>

      <div class="min-w-0">
        <div class="flex min-w-0 items-center gap-1.5">
          <span class="min-w-0 truncate font-medium">{{ team.name }}</span>
          <span class="rounded-full bg-black/10 px-1 text-[9px] text-black/60">{{ allMembers.length }}</span>
          <span v-if="team.is_default" class="rounded-full bg-blue-50 px-1.5 text-[9px] font-medium text-blue-500">Varsayılan</span>
        </div>
        <div class="text-muted truncate text-xs">
          <template v-if="team.supervisors.length">{{ team.supervisors.map((s) => `${s.first_name} ${s.last_name}`).join(", ") }}</template>
          <span v-else class="text-black/25">Sorumlu yok</span>
        </div>
      </div>
    </div>

    <!-- Right: avatar stack -->
    <div class="flex min-w-0 justify-end">
      <div v-if="allMembers.length" class="flex items-center">
        <UiAvatar
          v-for="(member, i) in visibleMembers"
          :key="member.auth_user_id"
          :path="member.avatar_path"
          :name="[member.first_name, member.last_name].filter(Boolean).join(' ')"
          size="sm"
          class="ring-2 ring-white"
          :style="{ marginLeft: i === 0 ? '0' : '-6px', zIndex: visibleMembers.length - i }" />
        <span v-if="extraCount" class="ml-2 text-xs text-black/35">+{{ extraCount }}</span>
      </div>
    </div>
  </button>
</template>
