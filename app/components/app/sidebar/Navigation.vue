<script setup lang="ts">
const rightPane = useState("right-pane", () => "tickets");
const { unreadCount } = useMessages();

const isTickets = computed(() => rightPane.value === "tickets");
const showTickets = () => (rightPane.value = "tickets");

const isMessages = computed(() => rightPane.value === "messages");
const showMessages = () => (rightPane.value = "messages");

const isNotes = computed(() => rightPane.value === "notes");
const showNotes = () => (rightPane.value = "notes");
</script>

<template>
  <div class="space-y-2">
    <UTooltip :delay-duration="0" :content="{ side: 'right' }" :ui="{ content: 'font-medium bg-black text-white ring-black' }" text="Talepler">
      <button
        type="button"
        class="flex w-full cursor-pointer items-center justify-center rounded-xl p-2 transition hover:bg-zinc-800/10"
        :class="isTickets ? 'bg-zinc-800/10 text-black' : 'text-black/60'"
        @click="showTickets">
        <UiSystemIcon :name="isTickets ? 'archivebox.fill' : 'archivebox'" weight="medium" class="size-6" />
      </button>
    </UTooltip>

    <UTooltip :delay-duration="0" :content="{ side: 'right' }" :ui="{ content: 'font-medium bg-black text-white ring-black' }" text="Mesajlar">
      <button
        type="button"
        class="relative flex w-full cursor-pointer items-center justify-center rounded-xl p-2 transition hover:bg-zinc-800/10"
        :class="isMessages ? 'bg-zinc-800/10 text-black' : 'text-black/60'"
        @click="showMessages">
        <UiSystemIcon :name="isMessages ? 'ellipsis.bubble.fill' : 'ellipsis.bubble'" weight="medium" class="size-6" />
        <span
          v-if="unreadCount"
          class="bg-snowy-mint-600 absolute -top-1 -right-1 flex size-5 min-w-4 items-center justify-center rounded-full text-center text-xs font-extrabold text-white ring-2">
          {{ unreadCount > 99 ? "99+" : unreadCount }}
        </span>
      </button>
    </UTooltip>

    <UTooltip :delay-duration="0" :content="{ side: 'right' }" :ui="{ content: 'font-medium bg-black text-white ring-black' }" text="Notlar">
      <button
        type="button"
        class="flex w-full cursor-pointer items-center justify-center rounded-xl p-2 transition hover:bg-zinc-800/10"
        :class="isNotes ? 'bg-zinc-800/10 text-black' : 'text-black/60'"
        @click="showNotes">
        <UiSystemIcon :name="isNotes ? 'bookmark.fill' : 'bookmark'" weight="medium" class="size-6" />
      </button>
    </UTooltip>
  </div>
</template>
