<!-- app/components/AppSidebar.vue -->
<script setup lang="ts">
import { toast } from "vue-sonner";
const { signOut } = useAuth();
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

const profileOpen = useState("profile-open", () => false);

const isTickets = computed(() => rightPane.value === "tickets");
const showTickets = () => (rightPane.value = "tickets");

const isMessages = computed(() => rightPane.value === "messages");
const showMessages = () => (rightPane.value = "messages");

type DepartmentUser = {
  id: string;
  name: string;
  title: string;
  online: boolean;
  role: "manager" | "staff";
  openedTickets: number;
  closedTickets: number;
};

type Department = {
  id: string;
  name: string;
  users: DepartmentUser[];
};

const avatarOf = (seed: string) => `https://testingbot.com/free-online-tools/random-avatar/200?u=${encodeURIComponent(seed)}`;

const departments = ref<Department[]>([
  {
    id: "product",
    name: "Ürün",
    users: [
      { id: "u1", name: "Selin Kaya", title: "Product Manager", online: true, role: "manager", openedTickets: 34, closedTickets: 29 },
      { id: "u2", name: "Ozan Yılmaz", title: "Product Designer", online: false, role: "staff", openedTickets: 12, closedTickets: 9 },
      { id: "u3", name: "Derya Öz", title: "UX Researcher", online: true, role: "staff", openedTickets: 8, closedTickets: 7 },
    ],
  },
  {
    id: "engineering",
    name: "Yazılım",
    users: [
      { id: "u4", name: "Ece Demir", title: "Frontend Developer", online: true, role: "staff", openedTickets: 26, closedTickets: 21 },
      { id: "u5", name: "Mert Aslan", title: "Backend Developer", online: false, role: "staff", openedTickets: 19, closedTickets: 16 },
      { id: "u6", name: "Can Aydın", title: "DevOps Engineer", online: false, role: "staff", openedTickets: 10, closedTickets: 10 },
    ],
  },
  {
    id: "operations",
    name: "Operasyon",
    users: [
      { id: "u7", name: "Ayşe Çetin", title: "Operations Lead", online: true, role: "manager", openedTickets: 41, closedTickets: 37 },
      { id: "u8", name: "Burak Şen", title: "Support Specialist", online: false, role: "staff", openedTickets: 17, closedTickets: 13 },
    ],
  },
]);

const openDepartments = ref<Record<string, boolean>>(Object.fromEntries(departments.value.map((d) => [d.id, true])));

const toggleDepartment = (id: string) => {
  openDepartments.value[id] = !openDepartments.value[id];
};

const usersOf = (department: Department) => [...department.users].sort((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name, "tr"));

const messageDrafts = ref<Record<string, string>>({});

const draftOf = (userId: string) => messageDrafts.value[userId] ?? "";

const setDraft = (userId: string, value: string) => {
  messageDrafts.value[userId] = value;
};

const sendMessageTo = (user: DepartmentUser, departmentName: string) => {
  const message = draftOf(user.id).trim();
  if (!message) return;

  toast.success(`${user.name} (${departmentName}) için demo mesaj gönderildi.`, {
    description: message,
  });
  setDraft(user.id, "");
};
</script>

<template>
  <aside class="shrink-0 p-3 flex flex-col justify-between">
    <div class="flex flex-col gap-3">
      <button
        v-if="data?.role === 'manager'"
        type="button"
        class="flex w-full border cursor-pointer border-dotted border-black/0 items-center gap-2 p-1.5 hover:bg-zinc-800/10 hover:border-zinc-500/5 rounded-lg transition text-left"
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
          class="flex w-full cursor-pointer items-center gap-2 p-1.5 hover:bg-zinc-800/10 rounded-lg transition text-left"
          :class="isTickets ? 'bg-zinc-800/10 border-black/5' : ''"
          @click="showTickets"
        >
          <UIcon name="i-akar-icons-inbox" class="size-3" />
          <span class="mt-0.5">Gelen Talepler</span>
        </button>
        <button
          type="button"
          class="flex w-full cursor-pointer items-center gap-2 p-1.5 hover:bg-zinc-800/10 rounded-lg transition text-left"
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

            <div v-if="openDepartments[department.id]">
              <UPopover
                v-for="user in usersOf(department)"
                :key="user.id"
                :content="{ side: 'right', align: 'start' }"
                :ui="{ content: 'rounded-xl ring-3 ring-white overflow-hidden' }"
              >
                <button type="button" class="flex w-full items-center gap-2 p-1.5 hover:bg-zinc-800/10 rounded-lg cursor-pointer transition text-left">
                  <UAvatar :src="avatarOf(user.id + user.name)" :class="user.online ? '' : 'opacity-20'" :alt="user.name" size="3xs" :chip="user.online" />
                  <p :class="user.online ? '' : 'opacity-20'">{{ user.name }}</p>
                </button>

                <template #content="{ close }">
                  <!-- cover -->
                  <div class="relative h-20 bg-center bg-cover bg-[#d8d9dd]">
                    <!-- edit icon (top-right) -->
                    <div class="absolute top-3 right-3 flex items-center gap-2">
                      <button
                        type="button"
                        class="shadow grid size-6 place-items-center rounded-full bg-white/70 hover:bg-white transition cursor-pointer backdrop-blur"
                        aria-label="Edit"
                      >
                        <UIcon name="i-akar-icons-pencil" />
                      </button>
                      <!-- create ticket -->
                      <button
                        @click="
                          openTicketModal();
                          close();
                        "
                        type="button"
                        class="shadow grid size-6 place-items-center rounded-full bg-white/70 hover:bg-white transition cursor-pointer backdrop-blur"
                        aria-label="Edit"
                      >
                        <UIcon name="i-akar-icons-paper-airplane" />
                      </button>
                    </div>

                    <!-- avatar overlap -->
                    <div class="absolute -bottom-5 left-5">
                      <div class="rounded-full ring-3 ring-white shadow-xl">
                        <UAvatar :src="avatarOf(user.id)" :alt="user.name" size="3xl" :chip="user.online" />
                      </div>
                    </div>
                  </div>

                  <!-- body -->
                  <div class="px-5 pt-8 pb-5 space-y-3">
                    <!-- name + title -->
                    <div class="space-y-1">
                      <p class="font-semibold leading-tight truncate">{{ user.name }}</p>
                      <p class="text-black/55 truncate">{{ user.title }}</p>
                    </div>

                    <!-- info rows -->
                    <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
                      <h2 class="flex items-center gap-2 text-black/40 min-w-24">
                        <span class="whitespace-nowrap">Departman:</span>
                      </h2>
                      <dd class="truncate text-black/65 space-x-1.5 items-center inline-flex">
                        <UIcon name="i-akar-icons-people-group" />
                        <span class="mt-0.5">{{ department.name }}</span>
                      </dd>

                      <h2 class="flex items-center gap-2 text-black/40 min-w-24">
                        <span class="whitespace-nowrap">İş tanımı:</span>
                      </h2>
                      <dd class="truncate text-black/65 space-x-1.5 items-center inline-flex">
                        <UIcon name="i-akar-icons-crown" />
                        <span class="mt-0.5">{{ user.role }}</span>
                      </dd>

                      <h2 class="flex items-center gap-2 text-black/40 min-w-24">
                        <span class="whitespace-nowrap">Açtığı talep:</span>
                      </h2>
                      <dd class="truncate text-black/65 space-x-1.5 items-center inline-flex">
                        <UIcon name="i-akar-icons-paper-airplane" />
                        <span class="mt-0.5">{{ user.openedTickets }}</span>
                      </dd>

                      <h2 class="flex items-center gap-2 text-black/40 min-w-24">
                        <span class="whitespace-nowrap">Kapattığı talep:</span>
                      </h2>
                      <dd class="truncate text-black/65 space-x-1.5 items-center inline-flex">
                        <UIcon name="i-akar-icons-circle-check" />
                        <span class="mt-0.5">{{ user.closedTickets }}</span>
                      </dd>
                    </dl>

                    <!-- message form -->
                    <form class="space-x-2" @submit.prevent="sendMessageTo(user, department.name)">
                      <UInput
                        class="w-full"
                        :model-value="draftOf(user.id)"
                        placeholder="Mesaj gönder..."
                        size="md"
                        @update:model-value="setDraft(user.id, String($event ?? ''))"
                      />
                    </form>
                  </div>
                </template>
              </UPopover>
            </div>
          </div>
        </div>
      </div>
    </div>

    <UPopover :content="{ side: 'top', align: 'start' }" :ui="{ content: 'rounded-xl ring-0 shadow-lg border border-black/15 bg-white' }">
      <button
        type="button"
        class="flex w-full border border-dotted border-black/0 items-center gap-2 hover:bg-zinc-800/10 hover:border-zinc-500/5 rounded-lg transition p-1.5 text-left"
      >
        <UAvatar :src="myAvatarUrl" :alt="[data?.first_name, data?.last_name].filter(Boolean).join(' ')" size="2xs" />
        <span class="mt-0.5">{{ [data?.first_name, data?.last_name].filter(Boolean).join(" ") }}</span>
      </button>

      <template #content="{ close }">
        <div class="p-1">
          <button
            type="button"
            class="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-zinc-800/10 transition"
            @click="
              profileOpen = true;
              close();
            "
          >
            <UAvatar :src="myAvatarUrl" :alt="[data?.first_name, data?.last_name].filter(Boolean).join(' ')" size="md" />
            <div class="min-w-0">
              <p class="truncate font-medium">{{ [data?.first_name, data?.last_name].filter(Boolean).join(" ") }}</p>
              <p v-if="data?.description" class="truncate text-black/50">{{ data.description }}</p>
            </div>
          </button>
        </div>
        <div class="border-t border-black/15" />
        <div class="p-1">
          <button
            type="button"
            class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-red-600 hover:bg-red-500/10 transition"
            @click="
              signOut();
              close();
            "
          >
            <UIcon name="i-akar-icons-sign-out" class="size-4" />
            <span>Çıkış yap</span>
          </button>
        </div>
      </template>
    </UPopover>
  </aside>
  <TicketCreateModal :open="ticketCreateOpen" @update:open="ticketCreateOpen = $event" />
  <AppSettingsModal :open="settingsOpen" @update:open="settingsOpen = $event" />
  <AppProfileModal v-model="profileOpen" />
</template>
