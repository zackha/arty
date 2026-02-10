<!-- app/components/AppSidebar.vue -->
<script setup lang="ts">
const supabase = useSupabaseClient();
const rightPane = useState("right-pane", () => "tickets");

const props = defineProps<{
  data?: {
    first_name?: string;
    last_name?: string;
    avatar_path?: string | null;
    description?: string | null;
    organization?: { name?: string; logo_path?: string | null } | null;
    role?: string;
  };
}>();

const orgLogoUrl = computed(() => {
  const p = props.data?.organization?.logo_path;
  if (!p) return "";
  return supabase.storage.from("org-logos").getPublicUrl(p).data.publicUrl;
});

const myAvatarUrl = computed(() => {
  const p = props.data?.avatar_path;
  if (!p) return "";
  return supabase.storage.from("user-avatars").getPublicUrl(p).data.publicUrl;
});

const ticketCreateOpen = ref(false);
const openTicketModal = () => (ticketCreateOpen.value = true);

const settingsOpen = ref(false);
const openSettingsModal = () => (settingsOpen.value = true);

const profileOpen = ref(false);
const openProfileModal = () => (profileOpen.value = true);

const isTickets = computed(() => rightPane.value === "tickets");
const showTickets = () => (rightPane.value = "tickets");

const isMessages = computed(() => rightPane.value === "messages");
const showMessages = () => (rightPane.value = "messages");
</script>

<template>
  <aside class="shrink-0 p-3 flex flex-col justify-between">
    <div class="flex flex-col gap-3">
      <button
        v-if="data?.role === 'manager'"
        type="button"
        class="flex w-full border border-dotted border-black/0 items-center gap-2 p-1.5 hover:bg-zinc-800/10 hover:border-zinc-500/5 rounded-lg transition text-left"
        @click="openSettingsModal"
      >
        <UAvatar :src="orgLogoUrl" :alt="data?.organization?.name" size="2xs" />
        <span class="mt-0.5">{{ data?.organization?.name }}</span>
      </button>

      <div class="space-y-1">
        <button
          type="button"
          class="flex cursor-pointer mb-3 shadow hover:shadow-emerald-600/30 w-full bg-white items-center gap-2 p-1.5 hover:bg-emerald-600 hover:text-white rounded-lg transition text-left"
          @click="openTicketModal"
        >
          <UIcon name="i-akar-icons-circle-plus" class="size-3" />
          <span class="mt-0.5">Yeni Talep</span>
        </button>
        <button
          type="button"
          class="flex w-full border border-dotted border-black/0 items-center gap-2 p-1.5 hover:bg-zinc-800/10 hover:border-zinc-500/5 rounded-lg transition text-left"
          :class="isTickets ? 'bg-zinc-800/10 border-black/5' : ''"
          @click="showTickets"
        >
          <UIcon name="i-akar-icons-inbox" class="size-3" />
          <span class="mt-0.5">Gelen Talepler</span>
        </button>
        <button
          type="button"
          class="flex w-full border border-dotted border-black/0 items-center gap-2 p-1.5 hover:bg-zinc-800/10 hover:border-zinc-500/5 rounded-lg transition text-left"
          :class="isMessages ? 'bg-zinc-800/10 border-black/5' : ''"
          @click="showMessages"
        >
          <UIcon name="i-akar-icons-chat-dots" class="size-3" />
          <span class="mt-0.5">Mesajlar</span>
        </button>
      </div>
    </div>

    <button
      type="button"
      class="flex w-full border border-dotted border-black/0 items-center gap-2 hover:bg-zinc-800/10 hover:border-zinc-500/5 rounded-lg transition p-1.5 text-left"
      @click="openProfileModal"
    >
      <UAvatar :src="myAvatarUrl" :alt="[data?.first_name, data?.last_name].filter(Boolean).join(' ')" size="2xs" />
      <span class="mt-0.5">{{ [data?.first_name, data?.last_name].filter(Boolean).join(" ") }}</span>
    </button>
  </aside>
  <TicketCreateModal :open="ticketCreateOpen" @update:open="ticketCreateOpen = $event" />
  <AppSettingsModal :open="settingsOpen" @update:open="settingsOpen = $event" />
  <AppProfileModal :open="profileOpen" @update:open="profileOpen = $event" />
</template>
