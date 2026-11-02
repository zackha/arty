<script setup lang="ts">
const { name } = defineProps<{ name: string }>();

const TONES: Array<[RegExp, string]> = [
  [/\.pdf$/i, "bg-red-500 ring-red-600"],
  [/\.(docx?|rtf|odt)$/i, "bg-blue-500 ring-blue-600"],
  [/\.(xlsx?|csv|ods)$/i, "bg-green-600 ring-green-700"],
  [/\.(zip|rar|7z|tar|gz)$/i, "bg-amber-500 ring-amber-600"],
];

const tone = computed(() => TONES.find(([pattern]) => pattern.test(name))?.[1] ?? "bg-zinc-500 ring-zinc-600");
</script>

<template>
  <div class="flex shrink-0 items-center justify-center rounded-[22%] ring-1 ring-inset" :class="tone">
    <UiSystemIcon name="text.document" weight="medium" class="size-[55%] text-white" />
  </div>
</template>
