<script setup lang="ts">
const props = defineProps<{
  user: SidebarUser;
}>();

defineEmits<{
  (e: "open-ticket"): void;
}>();
</script>

<template>
  <UPopover arrow :content="{ side: 'right', align: 'start' }" :ui="{ content: 'rounded-3xl shadow-xl w-46 ring-3 ring-white overflow-hidden', arrow: 'w-4.5 h-auto stroke-0' }">
    <UTooltip :delay-duration="0" :content="{ side: 'right' }" :ui="{ content: 'font-medium bg-black text-white ring-black' }" :text="user.name">
      <button type="button" class="flex w-full cursor-pointer items-center gap-2 rounded-xl p-2 transition hover:bg-zinc-800/10">
        <UiAvatar :name="user.name" :path="user.avatar_path" loading="lazy" :class="user.online ? '' : 'opacity-20'" size="xs" />
      </button>
    </UTooltip>

    <template #content>
      <div class="relative flex flex-col items-center justify-center overflow-hidden p-3 text-center">
        <div class="absolute inset-0 mask-[linear-gradient(to_bottom,black,transparent)] bg-cover bg-center opacity-70" style="background-image: url(/usercard-bg.svg)"></div>
        <div class="absolute inset-0 bg-white/40" />
        <div class="relative mb-2 flex shrink-0">
          <UiAvatar :name="user.name" :path="user.avatar_path" loading="lazy" size="3xl" class="size-18 shrink-0 shadow-xl ring-3 ring-white/70" />
          <div v-if="user.online" class="absolute right-0 bottom-0 size-5 rounded-full border-2 border-white bg-green-600" />
        </div>
        <p class="relative text-base font-semibold">{{ user.name }}</p>
        <p class="relative mb-2 text-black/40">{{ user.description }}</p>
        <div class="relative flex flex-wrap items-center justify-center gap-1.5">
          <span v-for="team in user.teams" :key="team" class="rounded-full border border-black/5 bg-black/6 px-2 py-0.5 text-xs font-semibold text-black/60">
            {{ team }}
          </span>
        </div>
        <p v-if="!user.online && user.last_seen_at" class="relative mt-2 text-[9px] text-black/45">
          Son görülme: <NuxtTime locale="tr-TR" :datetime="user.last_seen_at" relative />
        </p>
      </div>
    </template>
  </UPopover>
</template>
