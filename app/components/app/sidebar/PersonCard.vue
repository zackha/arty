<script setup lang="ts">
import { toast } from "vue-sonner";

const props = defineProps<{
  user: SidebarUser;
}>();

defineEmits<{
  (e: "open-ticket"): void;
}>();

const draft = ref("");

const sendMessage = () => {
  const message = draft.value.trim();
  if (!message) return;

  toast.success(`${props.user.name} (${props.user.departmentName}) için demo mesaj gönderildi.`, {
    description: message,
  });
  draft.value = "";
};
</script>

<template>
  <UPopover :content="{ side: 'right', align: 'start' }" :ui="{ content: 'rounded-xl ring-3 ring-white overflow-hidden' }">
    <UTooltip :delay-duration="0" :content="{ side: 'right' }" :ui="{ content: 'font-medium bg-black text-white ring-black' }" :text="user.name">
      <button type="button" class="flex w-full cursor-pointer items-center gap-2 rounded-xl p-2 transition hover:bg-zinc-800/10">
        <UiAvatar :name="user.name" loading="lazy" :class="user.online ? '' : 'opacity-20'" size="xs" />
      </button>
    </UTooltip>

    <template #content="{ close }">
      <div class="relative h-20 bg-[#d8d9dd] bg-cover bg-center">
        <div class="absolute top-3 right-3 flex items-center gap-2">
          <button
            type="button"
            class="grid size-6 cursor-pointer place-items-center rounded-full bg-white/70 shadow backdrop-blur transition hover:bg-white"
            aria-label="Create ticket"
            @click="
              $emit('open-ticket');
              close();
            ">
            <UIcon name="i-akar-icons-paper-airplane" />
          </button>
        </div>

        <div class="absolute -bottom-5 left-5">
          <div class="rounded-full shadow-xl ring-3 ring-white">
            <UiAvatar :name="user.name" loading="lazy" size="3xl" :chip="user.online" />
          </div>
        </div>
      </div>

      <div class="space-y-3 px-5 pt-8 pb-5">
        <div class="space-y-1">
          <p class="truncate font-semibold">{{ user.name }}</p>
          <p class="truncate text-black/55">{{ user.title }}</p>
        </div>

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

        <form class="space-x-2" @submit.prevent="sendMessage">
          <UInput v-model="draft" class="w-full" placeholder="Mesaj gönder..." size="md" />
        </form>
      </div>
    </template>
  </UPopover>
</template>
