<script setup lang="ts">
defineProps<{
  section: "organization" | "profile" | "notifications" | "users" | "teams" | "security" | "integrations" | "billing" | "apps" | "help";
}>();

defineEmits<{
  (e: "close"): void;
  (e: "update:section", value: "organization" | "profile" | "notifications" | "users" | "teams" | "security" | "integrations" | "billing" | "apps" | "help"): void;
}>();

const { signOut } = useAuth();
const { me } = useWorkspace();
const isStaff = computed(() => me.value?.role === "staff");

type SectionKey = "organization" | "profile" | "notifications" | "users" | "teams" | "security" | "integrations" | "billing" | "apps" | "help";

const sections = computed(() => [
  { key: "profile" as SectionKey, label: "Profil", icon: "akar-icons-person" },
  { key: "notifications" as SectionKey, label: "Bildirimler", icon: "akar-icons-bell" },
  { key: "apps" as SectionKey, label: "Uygulamalar", icon: "akar-icons-download" },
  ...(!isStaff.value
    ? [
        { key: "organization" as SectionKey, label: "Hesap Ayarları", icon: "akar-icons-gear" },
        { key: "users" as SectionKey, label: "Kullanıcılar", icon: "akar-icons-people-group" },
        { key: "teams" as SectionKey, label: "Takımlar", icon: "akar-icons-people-multiple" },
        { key: "billing" as SectionKey, label: "Faturalama", icon: "akar-icons-credit-card" },
      ]
    : []),
  { key: "security" as SectionKey, label: "Güvenlik", icon: "akar-icons-lock-on" },
  { key: "integrations" as SectionKey, label: "Entegrasyonlar", icon: "akar-icons-link-chain" },
  { key: "help" as SectionKey, label: "Yardım", icon: "akar-icons-question" },
]);
</script>

<template>
  <aside class="flex h-full flex-col border-r border-black/5 bg-desert-storm-50 p-3">
    <button type="button" class="mb-3 inline-flex size-9 items-center justify-center rounded-xl hover:bg-black/5" aria-label="Ayarları kapat" @click="$emit('close')">
      <UIcon name="i-akar-icons-cross" class="size-4" />
    </button>

    <button
      v-for="item in sections"
      :key="item.key"
      type="button"
      class="mb-1 flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left"
      :class="section === item.key ? 'bg-black/5' : 'hover:bg-black/5'"
      @click="$emit('update:section', item.key)">
      <UIcon :name="item.icon" class="size-4.5 shrink-0" />
      <span class="font-medium">{{ item.label }}</span>
    </button>

    <button type="button" class="mt-auto flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left text-red-600 hover:bg-red-500/10" @click="signOut">
      <UIcon name="i-akar-icons-sign-out" class="size-4.5 shrink-0" />
      <span class="font-medium">Çıkış yap</span>
    </button>
  </aside>
</template>
