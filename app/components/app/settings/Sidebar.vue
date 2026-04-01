<script setup lang="ts">
defineProps<{
  section: "organization" | "users" | "teams" | "help";
  organizationName: string;
  organizationLogoUrl: string;
}>();

defineEmits<{
  (e: "close"): void;
  (e: "update:section", value: "organization" | "users" | "teams" | "help"): void;
}>();

const sections = [
  { key: "users", label: "Kullanıcılar", icon: "person" },
  { key: "teams", label: "Takımlar", icon: "peoplegroup" },
  { key: "help", label: "Yardım", icon: "questionmark.circle" },
] as const;
</script>

<template>
  <aside class="bg-desert-storm-50 flex h-full flex-col border-r border-black/5 p-3">
    <button
      type="button"
      class="mb-3 inline-flex size-9 items-center justify-center rounded-xl transition hover:bg-black/5"
      aria-label="Ayarları kapat"
      @click="$emit('close')">
      <UIcon name="i-akar-icons-cross" class="size-4" />
    </button>

    <button
      type="button"
      class="mb-1 flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left transition"
      :class="section === 'organization' ? 'bg-black/5' : 'hover:bg-black/5'"
      @click="$emit('update:section', 'organization')">
      <UAvatar :src="organizationLogoUrl" :alt="organizationName" size="lg" class="shrink-0" />
      <div class="flex flex-col">
        <p class="truncate font-medium">{{ organizationName }}</p>
        <p class="text-black/35">Free</p>
      </div>
    </button>

    <button
      v-for="item in sections"
      :key="item.key"
      type="button"
      class="mb-1 flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left transition"
      :class="section === item.key ? 'bg-black/5' : 'hover:bg-black/5'"
      @click="$emit('update:section', item.key)">
      <UiSystemIcon :name="item.icon" weight="medium" class="size-4.5 shrink-0" />
      <span class="font-medium">{{ item.label }}</span>
    </button>
  </aside>
</template>
