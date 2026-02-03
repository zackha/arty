<!-- app/components/AppSidebar.vue -->
<script setup lang="ts">
const supabase = useSupabaseClient();

const props = defineProps<{
  data?: {
    first_name?: string;
    last_name?: string;
    avatar_path?: string;
    description?: string;
    organization?: { name?: string; logo_path?: string };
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

const ticketCreateOpen = useState<boolean>("ticket-create-open", () => false);
const openTicketModal = () => (ticketCreateOpen.value = true);
</script>

<template>
  <aside class="shrink-0 p-3 flex flex-col justify-between">
    <div class="flex flex-col gap-3">
      <NuxtLink
        to="/settings"
        active-class="bg-zinc-800/10 border-black/5"
        class="flex border border-dotted border-black/0 items-center gap-2 p-1.5 hover:bg-zinc-800/10 hover:border-zinc-500/5 rounded-lg transition"
      >
        <UAvatar :src="orgLogoUrl" :alt="data?.organization?.name" size="2xs" />
        <span class="mt-0.5">{{ data?.organization?.name }}</span>
      </NuxtLink>

      <div class="space-y-1">
        <!--
        <button
          type="button"
          class="flex cursor-pointer mb-3 shadow hover:shadow-emerald-600/30 w-full bg-white items-center gap-2 p-1.5 hover:bg-emerald-600 hover:text-white rounded-lg transition text-left"
          @click="openTicketModal"
        >
          <UIcon name="i-akar-icons-circle-plus" class="size-3" />
          <span class="mt-0.5">Yeni Talep</span>
        </button>
          -->
        <NuxtLink
          to="/"
          active-class="bg-zinc-800/10 border-black/5"
          class="flex border border-dotted border-black/0 items-center gap-2 p-1.5 hover:bg-zinc-800/10 hover:border-zinc-500/5 rounded-lg transition"
        >
          <UIcon name="i-akar-icons-inbox" class="size-3" />
          <span class="mt-0.5">Gelen Talepler</span>
        </NuxtLink>
        <NuxtLink
          to="/my-tickets"
          active-class="bg-zinc-800/10 border-black/5"
          class="flex border border-dotted border-black/0 items-center gap-2 p-1.5 hover:bg-zinc-800/10 hover:border-zinc-500/5 rounded-lg transition"
        >
          <UIcon name="i-akar-icons-paper-airplane" class="size-3" />
          <span class="mt-0.5">Taleplerim</span>
        </NuxtLink>
        <NuxtLink
          to="/messages"
          active-class="bg-zinc-800/10 border-black/5"
          class="flex border border-dotted border-black/0 items-center gap-2 p-1.5 hover:bg-zinc-800/10 hover:border-zinc-500/5 rounded-lg transition"
        >
          <UIcon name="i-akar-icons-chat-dots" class="size-3" />
          <span class="mt-0.5">Mesajlar</span>
        </NuxtLink>
      </div>
    </div>

    <NuxtLink
      to="/profile"
      active-class="bg-zinc-800/10 border-black/5"
      class="flex border border-dotted border-black/0 items-center gap-2 hover:bg-zinc-800/10 hover:border-zinc-500/5 rounded-lg transition p-1.5"
    >
      <UAvatar :src="myAvatarUrl" :alt="[data?.first_name, data?.last_name].filter(Boolean).join(' ')" size="2xs" />
      <span class="mt-0.5">{{ [data?.first_name, data?.last_name].filter(Boolean).join(" ") }}</span>
    </NuxtLink>
  </aside>
</template>
