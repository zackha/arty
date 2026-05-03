<script setup lang="ts">
const PRESETS = [
  { label: "Dilbilgisini düzelt", icon: "i-lucide-spell-check", instruction: "Fix grammar and spelling errors" },
  { label: "Daha resmi yap", icon: "i-lucide-briefcase", instruction: "Make the tone more formal and professional" },
  { label: "Genişlet", icon: "i-lucide-expand", instruction: "Expand with more details and context" },
  { label: "Özetle", icon: "i-lucide-align-left", instruction: "Summarize concisely" },
];

defineProps<{ plain?: boolean }>();
const model = defineModel<string>({ required: true });
const open = ref(false);
const customInstruction = ref("");
const loading = ref(false);
const hasError = ref(false);

const run = async (instruction: string) => {
  if (!model.value.trim() || loading.value) return;
  loading.value = true;
  hasError.value = false;
  try {
    const { result } = await $fetch<{ result: string }>("/api/ai/edit-text", {
      method: "POST",
      body: { text: model.value, instruction },
    });
    model.value = result;
    open.value = false;
    customInstruction.value = "";
  } catch {
    hasError.value = true;
  } finally {
    loading.value = false;
  }
};

const runCustom = () => {
  if (customInstruction.value.trim()) run(customInstruction.value.trim());
};
</script>

<template>
  <UPopover v-model:open="open" :content="{ align: 'end', side: 'right' }" :ui="{ content: 'shadow-card rounded-2xl -mb-1' }">
    <UTooltip :delay-duration="0" :content="{ side: 'top' }" :ui="{ content: 'font-medium bg-black text-white ring-black' }" text="Yapay zeka ile düzenle">
      <button
        type="button"
        :disabled="!model.trim()"
        :class="
          plain
            ? [
                'inline-flex cursor-pointer items-center justify-center rounded-lg p-1.5 transition hover:text-black disabled:cursor-default disabled:opacity-40',
                open ? 'bg-black/5 text-black' : 'text-black/50',
              ]
            : [
                'ring-accented hover:bg-elevated flex size-8 cursor-pointer items-center justify-center rounded-full text-black/60 shadow-sm ring transition ring-inset disabled:cursor-default disabled:opacity-40',
                open && 'bg-elevated text-black',
              ]
        ">
        <UiSystemIcon name="sparkles.2" weight="medium" class="size-4.5" />
      </button>
    </UTooltip>

    <template #content>
      <div class="w-48 space-y-1.5 overflow-hidden p-2">
        <div class="space-y-0.5">
          <button
            v-for="preset in PRESETS"
            :key="preset.label"
            type="button"
            :disabled="loading"
            class="group flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.75 text-left transition hover:bg-black/5 active:bg-black/8 disabled:opacity-40"
            @click="run(preset.instruction)">
            <UIcon :name="preset.icon" class="size-3.5 shrink-0 transition group-hover:text-black/50" />
            <span class="font-medium transition group-hover:text-black/80">{{ preset.label }}</span>
          </button>
        </div>
        <div class="flex items-center gap-1 rounded-xl border border-black/8 bg-black/2 px-2.5 transition focus-within:border-black/15">
          <input
            v-model="customInstruction"
            :disabled="loading"
            placeholder="Özel talimat..."
            class="min-w-0 flex-1 bg-transparent py-2 text-black/75 outline-none placeholder:text-black/25 disabled:opacity-50"
            @keydown.enter.prevent="runCustom" />
          <button
            type="button"
            :disabled="loading || !customInstruction.trim()"
            class="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-black/35 transition hover:bg-black/8 hover:text-black/60 disabled:opacity-40"
            @click="runCustom">
            <UIcon name="i-lucide-corner-down-left" class="size-3.5" />
          </button>
        </div>
        <p v-if="hasError" class="px-3 pb-2.5 text-xs text-red-400">Bir hata oluştu, tekrar deneyin.</p>
      </div>
    </template>
  </UPopover>
</template>
