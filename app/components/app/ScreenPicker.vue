<script setup lang="ts">
// The desktop app's screen picker, for getDisplayMedia (electron/main.cjs asks; macOS 15+ uses its own instead):
// screens first, then windows, each with a preview. One click shares it; closing it is "never mind".
const sources = ref<ElectronScreenSource[]>([]);
let answer: ((id: string | null) => void) | undefined;

const screens = computed(() => sources.value.filter((source) => source.kind === "screen"));
const windows = computed(() => sources.value.filter((source) => source.kind === "window"));
const screenName = (index: number) => (screens.value.length > 1 ? `Ekran ${index + 1}` : "Tüm ekran");

const pick = (id: string | null) => {
  answer?.(id);
  answer = undefined;
  sources.value = [];
};

onMounted(() =>
  window.electron?.onPickScreen?.(
    (list) =>
      new Promise((resolve) => {
        if (!list.length) return resolve(null);
        answer?.(null);
        answer = resolve;
        sources.value = list;
      }),
  ),
);
</script>

<template>
  <UModal
    :open="sources.length > 0"
    title="Ne paylaşmak istersin?"
    description="Birine tıkla, paylaşım hemen başlar."
    :ui="{ content: 'max-w-150 rounded-[28px]' }"
    @update:open="(open) => !open && pick(null)">
    <template #content>
      <div class="flex max-h-[80vh] flex-col">
        <div class="flex items-start justify-between px-5.5 pt-5.5 pb-3.5">
          <div>
            <p class="text-[17px] font-semibold tracking-tight">Ne paylaşmak istersin?</p>
            <p class="mt-0.5 text-[13px] text-black/55">Birine tıkla, paylaşım hemen başlar.</p>
          </div>
          <button type="button" aria-label="Kapat" class="grid size-7.5 cursor-pointer place-items-center rounded-full bg-black/6 hover:bg-black/10" @click="pick(null)">
            <UiSystemIcon name="xmark" weight="medium" class="size-2.5" />
          </button>
        </div>

        <div class="flex min-h-0 flex-col gap-2.5 overflow-y-auto px-5.5 pb-5.5">
          <p class="text-[11px] font-semibold text-black/50">Ekranlar</p>
          <div class="grid grid-cols-2 gap-3">
            <button v-for="(source, index) in screens" :key="source.id" type="button" class="group flex cursor-pointer flex-col gap-1.5 text-left" @click="pick(source.id)">
              <img :src="source.thumbnail" alt="" class="aspect-video w-full rounded-xl bg-zinc-200 object-contain ring-black/85 ring-offset-2 group-hover:ring-2" />
              <span class="text-xs font-semibold">{{ screenName(index) }}</span>
            </button>
          </div>

          <template v-if="windows.length">
            <p class="mt-2 text-[11px] font-semibold text-black/50">Pencereler</p>
            <div class="grid grid-cols-3 gap-3">
              <button v-for="source in windows" :key="source.id" type="button" class="group flex min-w-0 cursor-pointer flex-col gap-1.5 text-left" @click="pick(source.id)">
                <img :src="source.thumbnail" alt="" class="aspect-16/10 w-full rounded-[10px] bg-zinc-100 object-contain ring-black/85 ring-offset-2 group-hover:ring-2" />
                <span class="flex min-w-0 items-center gap-1.5 text-xs font-medium text-black/75">
                  <img v-if="source.icon" :src="source.icon" alt="" class="size-3.5 shrink-0" />
                  <span class="truncate">{{ source.name }}</span>
                </span>
              </button>
            </div>
          </template>
        </div>
      </div>
    </template>
  </UModal>
</template>
