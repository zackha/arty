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

type DepartmentUser = {
  id: string;
  name: string;
  title: string;
  online: boolean;
};

type Department = {
  id: string;
  name: string;
  users: DepartmentUser[];
};

const avatarOf = (seed: string) => `https://testingbot.com/free-online-tools/random-avatar/30?u=${encodeURIComponent(seed)}`;

const departments = ref<Department[]>([
  {
    id: "product",
    name: "Ürün",
    users: [
      { id: "u1", name: "Selin Kaya", title: "Product Manager", online: true },
      { id: "u2", name: "Ozan Yılmaz", title: "Product Designer", online: false },
      { id: "u3", name: "Derya Öz", title: "UX Researcher", online: true },
    ],
  },
  {
    id: "engineering",
    name: "Yazılım",
    users: [
      { id: "u4", name: "Ece Demir", title: "Frontend Developer", online: true },
      { id: "u5", name: "Mert Aslan", title: "Backend Developer", online: false },
      { id: "u6", name: "Can Aydın", title: "DevOps Engineer", online: false },
    ],
  },
  {
    id: "operations",
    name: "Operasyon",
    users: [
      { id: "u7", name: "Ayşe Çetin", title: "Operations Lead", online: true },
      { id: "u8", name: "Burak Şen", title: "Support Specialist", online: false },
    ],
  },
]);

const openDepartments = ref<Record<string, boolean>>(Object.fromEntries(departments.value.map((d) => [d.id, true])));

const toggleDepartment = (id: string) => {
  openDepartments.value[id] = !openDepartments.value[id];
};

const usersOf = (department: Department) => [...department.users].sort((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name, "tr"));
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

      <div class="space-y-2">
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
          class="flex w-full items-center gap-2 p-1.5 hover:bg-zinc-800/10 rounded-lg transition text-left"
          :class="isTickets ? 'bg-zinc-800/10 border-black/5' : ''"
          @click="showTickets"
        >
          <UIcon name="i-akar-icons-inbox" class="size-3" />
          <span class="mt-0.5">Gelen Talepler</span>
        </button>
        <button
          type="button"
          class="flex w-full items-center gap-2 p-1.5 hover:bg-zinc-800/10 rounded-lg transition text-left"
          :class="isMessages ? 'bg-zinc-800/10 border-black/5' : ''"
          @click="showMessages"
        >
          <UIcon name="i-akar-icons-chat-dots" class="size-3" />
          <span class="mt-0.5">Mesajlar</span>
        </button>

        <div class="space-y-2">
          <div v-for="department in departments" :key="department.id" class="group">
            <button type="button" class="inline-flex w-full p-1.5 text-black/30 hover:text-black transition items-center gap-2 text-left" @click="toggleDepartment(department.id)">
              <span class="transition">{{ department.name }}</span>
              <UIcon name="i-akar-icons-chevron-down" class="size-2 transition opacity-0 group-hover:opacity-100" :class="openDepartments[department.id] ? 'rotate-180' : ''" />
            </button>

            <div v-if="openDepartments[department.id]" class="">
              <div
                v-for="user in usersOf(department)"
                :key="user.id"
                class="flex w-full items-center gap-2 p-1.5 hover:bg-zinc-800/10 rounded-lg cursor-pointer transition text-left"
              >
                <UAvatar :src="avatarOf(user.id + user.name)" :class="user.online ? '' : 'opacity-20'" :alt="user.name" size="3xs" :chip="user.online" />
                <p :class="user.online ? '' : 'opacity-20'">{{ user.name }}</p>
              </div>
            </div>
          </div>
        </div>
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
