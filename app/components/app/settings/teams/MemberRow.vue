<script setup lang="ts">
// Someone in a team's sheet, under Sorumlular or Üyeler: the ⋯ menu moves them to the other or out of the team (not
// out of Arty's default team, which keeps everyone).
const props = defineProps<{
  teamRole: TeamRole;
  user: WorkspaceUser;
  readonly?: boolean;
}>();

const emit = defineEmits<{
  (e: "remove"): void;
  (e: "update:teamRole", value: TeamRole): void;
}>();

const items = computed(() => [
  [
    props.teamRole === "member"
      ? { label: "Sorumlu yap", onSelect: () => emit("update:teamRole", "supervisor") }
      : { label: "Üye yap", onSelect: () => emit("update:teamRole", "member") },
  ],
  ...(props.readonly ? [] : [[{ label: "Takımdan çıkar", color: "error" as const, onSelect: () => emit("remove") }]]),
]);
</script>

<template>
  <AppSettingsSharedRow :label="personName(user)" :description="user.description ?? undefined">
    <template #icon>
      <UiAvatar :user="user" size="sm" />
    </template>

    <UDropdownMenu :items="items" :content="{ align: 'end', side: 'bottom', sideOffset: 6 }">
      <button type="button" class="grid size-6 cursor-pointer place-items-center rounded-full text-black/50 hover:bg-black/5" :aria-label="`${personName(user)} için seçenekler`">
        <UiSystemIcon name="ellipsis" weight="medium" class="size-3.5" />
      </button>
    </UDropdownMenu>
  </AppSettingsSharedRow>
</template>
