<script setup lang="ts">
// macOS 27's settings sidebar: edge to edge and translucent over what's behind the window, the account card (Profil),
// then the panes in groups. ↑ and ↓ walk the panes, as in any macOS list.
const emit = defineEmits<{ close: [] }>();

const navigation = inject(SETTINGS_NAVIGATION)!;
const { me, organization } = useWorkspace();

const nav = useTemplateRef("nav");

const isManager = computed(() => me.value?.role === "manager");
const groups = computed(() => SETTINGS_GROUPS.map((group) => group.filter((pane) => isManager.value || !pane.managerOnly)).filter((group) => group.length));

const step = async (by: 1 | -1) => {
  const order = [SETTINGS_PROFILE, ...groups.value.flat()].map((pane) => pane.key);
  const next = order[Math.min(order.length - 1, Math.max(0, order.indexOf(navigation.section.value) + by))]!;
  navigation.go(next);
  await nextTick();
  nav.value?.querySelector<HTMLElement>(`[data-pane="${next}"]`)?.focus();
};
</script>

<template>
  <aside class="relative flex w-58 shrink-0 flex-col bg-[rgb(241_238_234/0.74)] shadow-[inset_-0.5px_0_0_rgb(0_0_0/0.1)] backdrop-blur-[40px] backdrop-saturate-170">
    <button
      type="button"
      class="absolute top-3 left-3 grid size-7 cursor-pointer place-items-center rounded-full bg-white/62 text-black/60 shadow-[inset_0_0.5px_0_rgb(255_255_255/0.95),0_0_0_0.5px_rgb(0_0_0/0.13),0_1px_2px_rgb(0_0_0/0.05),0_4px_14px_rgb(0_0_0/0.06)] backdrop-blur-md backdrop-saturate-180 active:bg-black/8"
      aria-label="Ayarları kapat"
      @click="emit('close')">
      <UiSystemIcon name="xmark" weight="semibold" class="size-2.75" />
    </button>

    <nav ref="nav" class="min-h-0 flex-1 overflow-y-auto px-2.5 pt-13 pb-4" aria-label="Ayarlar" @keydown.down.prevent="step(1)" @keydown.up.prevent="step(-1)">
      <button
        type="button"
        data-pane="profile"
        class="flex h-11.5 w-full cursor-pointer items-center gap-2 squircle-lg px-1.5 text-left focus-visible:outline-2 focus-visible:outline-blue-500/50"
        :class="navigation.section.value === 'profile' ? 'bg-blue-500 text-white' : 'hover:bg-black/4'"
        :aria-current="navigation.section.value === 'profile' ? 'page' : undefined"
        @click="navigation.go('profile')">
        <UiAvatar :user="me" size="md" class="size-9.5" />
        <span class="min-w-0">
          <span class="block truncate font-semibold">{{ personName(me) }}</span>
          <span class="block truncate text-xs" :class="navigation.section.value === 'profile' ? 'text-white/80' : 'text-black/50'">{{ organization?.name }}</span>
        </span>
      </button>

      <div v-for="(group, index) in groups" :key="index" class="mt-3.25">
        <button
          v-for="pane in group"
          :key="pane.key"
          type="button"
          :data-pane="pane.key"
          class="flex h-8 w-full cursor-pointer items-center gap-1.75 squircle-lg px-2.25 text-left focus-visible:outline-2 focus-visible:outline-blue-500/50"
          :class="navigation.section.value === pane.key ? 'bg-blue-500 text-white' : 'hover:bg-black/4'"
          :aria-current="navigation.section.value === pane.key ? 'page' : undefined"
          @click="navigation.go(pane.key)">
          <AppSettingsSharedTile :icon="pane.icon!" :color="pane.color!" />
          <span class="truncate">{{ pane.label }}</span>
        </button>
      </div>
    </nav>
  </aside>
</template>
