<script setup lang="ts">
const props = defineProps<{
  teamRole: "member" | "supervisor";
  user: WorkspaceUser;
  readonly?: boolean;
}>();

const emit = defineEmits<{
  (e: "remove"): void;
  (e: "update:teamRole", value: "member" | "supervisor"): void;
}>();

const items = computed(() => [
  [
    {
      label: "Üye",
      icon: props.teamRole === "member" ? "i-akar-icons-check" : undefined,
      onSelect: () => emit("update:teamRole", "member"),
    },
    {
      label: "Sorumlu",
      icon: props.teamRole === "supervisor" ? "i-akar-icons-check" : undefined,
      onSelect: () => emit("update:teamRole", "supervisor"),
    },
  ],
  ...(props.readonly
    ? []
    : [
        [
          {
            label: "Sil",
            color: "error" as const,
            icon: "i-akar-icons-trash-can" as const,
            onSelect: () => emit("remove"),
          },
        ],
      ]),
]);
</script>

<template>
  <div class="flex items-center gap-3 border-t border-black/8 px-3 py-2.5 first:border-t-0">
    <UiAvatar :path="user.avatar_path" :name="[user.first_name, user.last_name].filter(Boolean).join(' ')" size="lg" />

    <div class="min-w-0 flex-1">
      <div class="flex min-w-0 flex-1 items-center gap-2">
        <p class="min-w-0 truncate font-medium">{{ user.first_name }} {{ user.last_name }}</p>
        <span v-if="teamRole === 'supervisor'" class="rounded-full bg-black/5 px-2 py-0.5 text-[9px] font-medium text-black/60">Sorumlu</span>
      </div>

      <p class="truncate text-sm text-black/45">{{ user.description }}</p>
    </div>

    <UDropdownMenu :items="items" :content="{ align: 'end', side: 'bottom', sideOffset: 6 }">
      <button type="button" class="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-black/35 transition">
        <UiSystemIcon name="ellipsis" weight="medium" class="size-4" />
      </button>
    </UDropdownMenu>
  </div>
</template>
