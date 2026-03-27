<!-- app/components/AppSidebar.vue -->
<script setup lang="ts">
import { toast } from "vue-sonner";
const { signOut } = useAuth();
const rightPane = useState("right-pane", () => "tickets");

defineProps<{
  data?: {
    first_name?: string;
    last_name?: string;
    avatar_path?: string | null;
    description?: string | null;
    role?: string;
  };
}>();

const ticketCreateOpen = useState<boolean>("ticket-create-open", () => false);
const openTicketModal = () => (ticketCreateOpen.value = true);

const settingsOpen = ref(false);
const openSettingsModal = () => (settingsOpen.value = true);

const profileOpen = ref(false);

const isTickets = computed(() => rightPane.value === "tickets");
const showTickets = () => (rightPane.value = "tickets");

const isMessages = computed(() => rightPane.value === "messages");
const showMessages = () => (rightPane.value = "messages");

const isNotes = computed(() => rightPane.value === "notes");
const showNotes = () => (rightPane.value = "notes");

const departments = [
  {
    name: "Ürün",
    users: [
      { id: "u1", name: "Selin Kaya", title: "Product Manager", online: true, role: "manager", openedTickets: 34, closedTickets: 29 },
      { id: "u2", name: "Ozan Yılmaz", title: "Product Designer", online: false, role: "staff", openedTickets: 12, closedTickets: 9 },
      { id: "u3", name: "Derya Öz", title: "UX Researcher", online: true, role: "staff", openedTickets: 8, closedTickets: 7 },
    ],
  },
  {
    name: "Yazılım",
    users: [
      { id: "u4", name: "Ece Demir", title: "Frontend Developer", online: true, role: "staff", openedTickets: 26, closedTickets: 21 },
      { id: "u5", name: "Mert Aslan", title: "Backend Developer", online: false, role: "staff", openedTickets: 19, closedTickets: 16 },
    ],
  },
  {
    name: "Operasyon",
    users: [{ id: "u7", name: "Ayşe Çetin", title: "Operations Lead", online: true, role: "manager", openedTickets: 41, closedTickets: 37 }],
  },
] as const;

const sidebarUsers = computed<SidebarUser[]>(() =>
  departments
    .flatMap((department) => department.users.map((user) => ({ ...user, departmentName: department.name })))
    .sort((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name, "tr")),
);

const messageDrafts = ref<Record<string, string>>({});

const draftOf = (userId: string) => messageDrafts.value[userId] ?? "";

const setDraft = (userId: string, value: string) => {
  messageDrafts.value[userId] = value;
};

const sendMessageTo = (user: SidebarUser) => {
  const message = draftOf(user.id).trim();
  if (!message) return;

  toast.success(`${user.name} (${user.departmentName}) için demo mesaj gönderildi.`, {
    description: message,
  });
  setDraft(user.id, "");
};
</script>

<template>
  <aside class="flex shrink-0 flex-col justify-between p-3">
    <div class="flex flex-col gap-3">
      <div class="space-y-2">
        <UTooltip :delay-duration="0" :content="{ side: 'right' }" :ui="{ content: 'font-medium bg-black text-white ring-black' }" text="Talepler">
          <button
            type="button"
            class="flex w-full cursor-pointer items-center justify-center rounded-xl p-2 transition hover:bg-zinc-800/10"
            :class="isTickets ? 'bg-zinc-800/10 text-black' : 'text-black/60'"
            @click="showTickets">
            <SfIcon :name="isTickets ? 'archivebox.fill' : 'archivebox'" weight="medium" class="size-6" />
          </button>
        </UTooltip>
        <UTooltip :delay-duration="0" :content="{ side: 'right' }" :ui="{ content: 'font-medium bg-black text-white ring-black' }" text="Mesajlar">
          <button
            type="button"
            class="flex w-full cursor-pointer items-center justify-center rounded-xl p-2 transition hover:bg-zinc-800/10"
            :class="isMessages ? 'bg-zinc-800/10 text-black' : 'text-black/60'"
            @click="showMessages">
            <SfIcon :name="isMessages ? 'ellipsis.bubble.fill' : 'ellipsis.bubble'" weight="medium" class="size-6" />
          </button>
        </UTooltip>
        <UTooltip :delay-duration="0" :content="{ side: 'right' }" :ui="{ content: 'font-medium bg-black text-white ring-black' }" text="Notlar">
          <button
            type="button"
            class="flex w-full cursor-pointer items-center justify-center rounded-xl p-2 transition hover:bg-zinc-800/10"
            :class="isNotes ? 'bg-zinc-800/10 text-black' : 'text-black/60'"
            @click="showNotes">
            <SfIcon :name="isNotes ? 'bookmark.fill' : 'bookmark'" weight="medium" class="size-6" />
          </button>
        </UTooltip>
        <div class="h-px w-full bg-zinc-800/10"></div>
        <div class="space-y-1">
          <UPopover v-for="user in sidebarUsers" :key="user.id" :content="{ side: 'right', align: 'start' }" :ui="{ content: 'rounded-xl ring-3 ring-white overflow-hidden' }">
            <UTooltip :delay-duration="0" :content="{ side: 'right' }" :ui="{ content: 'font-medium bg-black text-white ring-black' }" :text="user.name">
              <button type="button" class="flex w-full cursor-pointer items-center gap-2 rounded-xl p-2 transition hover:bg-zinc-800/10">
                <AppAvatar :name="user.name" loading="lazy" :class="user.online ? '' : 'opacity-20'" size="xs" />
              </button>
            </UTooltip>

            <template #content="{ close }">
              <!-- cover -->
              <div class="relative h-20 bg-[#d8d9dd] bg-cover bg-center">
                <div class="absolute top-3 right-3 flex items-center gap-2">
                  <!-- create ticket -->
                  <button
                    @click="
                      openTicketModal();
                      close();
                    "
                    type="button"
                    class="grid size-6 cursor-pointer place-items-center rounded-full bg-white/70 shadow backdrop-blur transition hover:bg-white"
                    aria-label="Create ticket">
                    <UIcon name="i-akar-icons-paper-airplane" />
                  </button>
                </div>

                <!-- avatar overlap -->
                <div class="absolute -bottom-5 left-5">
                  <div class="rounded-full shadow-xl ring-3 ring-white">
                    <AppAvatar :name="user.name" loading="lazy" size="3xl" :chip="user.online" />
                  </div>
                </div>
              </div>

              <!-- body -->
              <div class="space-y-3 px-5 pt-8 pb-5">
                <!-- name + title -->
                <div class="space-y-1">
                  <p class="truncate leading-tight font-semibold">{{ user.name }}</p>
                  <p class="truncate text-black/55">{{ user.title }}</p>
                </div>

                <!-- info rows -->
                <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
                  <h2 class="flex min-w-24 items-center gap-2 text-black/40">
                    <span class="whitespace-nowrap">Departman:</span>
                  </h2>
                  <dd class="inline-flex items-center space-x-1.5 truncate text-black/65">
                    <UIcon name="i-akar-icons-people-group" />
                    <span>{{ user.departmentName }}</span>
                  </dd>

                  <h2 class="flex min-w-24 items-center gap-2 text-black/40">
                    <span class="whitespace-nowrap">İş tanımı:</span>
                  </h2>
                  <dd class="inline-flex items-center space-x-1.5 truncate text-black/65">
                    <UIcon name="i-akar-icons-crown" />
                    <span>{{ user.role }}</span>
                  </dd>

                  <h2 class="flex min-w-24 items-center gap-2 text-black/40">
                    <span class="whitespace-nowrap">Açtığı talep:</span>
                  </h2>
                  <dd class="inline-flex items-center space-x-1.5 truncate text-black/65">
                    <UIcon name="i-akar-icons-paper-airplane" />
                    <span>{{ user.openedTickets }}</span>
                  </dd>

                  <h2 class="flex min-w-24 items-center gap-2 text-black/40">
                    <span class="whitespace-nowrap">Kapattığı talep:</span>
                  </h2>
                  <dd class="inline-flex items-center space-x-1.5 truncate text-black/65">
                    <UIcon name="i-akar-icons-circle-check" />
                    <span>{{ user.closedTickets }}</span>
                  </dd>
                </dl>

                <!-- message form -->
                <form class="space-x-2" @submit.prevent="sendMessageTo(user)">
                  <UInput class="w-full" :model-value="draftOf(user.id)" placeholder="Mesaj gönder..." size="md" @update:model-value="setDraft(user.id, String($event ?? ''))" />
                </form>
              </div>
            </template>
          </UPopover>
        </div>
      </div>
    </div>
    <div class="space-y-2">
      <UTooltip :delay-duration="0" :content="{ side: 'right' }" :ui="{ content: 'font-medium bg-black text-white ring-black' }" text="Ayarlar">
        <button
          v-if="data?.role === 'manager'"
          type="button"
          class="flex w-full cursor-pointer items-center justify-center rounded-xl p-2 text-black/60 transition hover:bg-zinc-800/10"
          @click="openSettingsModal">
          <SfIcon name="gearshape" weight="medium" class="size-6" />
        </button>
      </UTooltip>
      <UPopover :content="{ side: 'top', align: 'start' }" :ui="{ content: 'rounded-xl ring-0 shadow-lg border border-black/15 bg-white' }">
        <UTooltip :delay-duration="0" :content="{ side: 'right' }" :ui="{ content: 'font-medium bg-black text-white ring-black' }" text="Profil">
          <button type="button" class="flex w-full cursor-pointer items-center gap-2 rounded-xl p-2 transition hover:bg-zinc-800/10">
            <AppAvatar :path="data?.avatar_path" :name="[data?.first_name, data?.last_name].filter(Boolean).join(' ')" size="xs" />
          </button>
        </UTooltip>

        <template #content="{ close }">
          <div class="p-1">
            <button
              type="button"
              class="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition hover:bg-zinc-800/10"
              @click="
                profileOpen = true;
                close();
              ">
              <AppAvatar :path="data?.avatar_path" :name="[data?.first_name, data?.last_name].filter(Boolean).join(' ')" size="md" />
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
              class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-red-600 transition hover:bg-red-500/10"
              @click="
                signOut();
                close();
              ">
              <UIcon name="i-akar-icons-sign-out" class="size-4" />
              <span>Çıkış yap</span>
            </button>
          </div>
        </template>
      </UPopover>
    </div>
  </aside>
  <TicketCreateModal v-model="ticketCreateOpen" />
  <AppSettingsModal v-model="settingsOpen" />
  <AppProfileModal v-model="profileOpen" />
</template>
