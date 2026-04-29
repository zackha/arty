<script lang="ts">
const activeStack: symbol[] = [];
</script>

<script setup lang="ts">
const files = defineModel<File[]>({ required: true });
const { to, fixed = false } = defineProps<{ to?: string; fixed?: boolean }>();

const { useAttachmentDropzone } = useFileStorage();
const { dragCounter, onFiles, onDragEnter: _enter, onDragLeave: _leave, onDragOver: _over, onDrop: _drop } = useAttachmentDropzone(files);

const id = Symbol();
const isTop = () => activeStack[activeStack.length - 1] === id;

const onDragEnter = (e: DragEvent) => {
  if (isTop()) _enter(e);
};
const onDragLeave = () => {
  if (isTop()) _leave();
};
const onDragOver = (e: DragEvent) => {
  if (isTop()) _over(e);
};
const onDrop = (e: DragEvent) => {
  if (isTop()) _drop(e);
};

onMounted(() => {
  activeStack.push(id);
  document.addEventListener("dragenter", onDragEnter, true);
  document.addEventListener("dragleave", onDragLeave, true);
  document.addEventListener("dragover", onDragOver, true);
  document.addEventListener("drop", onDrop, true);
});

onUnmounted(() => {
  activeStack.splice(activeStack.indexOf(id), 1);
  document.removeEventListener("dragenter", onDragEnter, true);
  document.removeEventListener("dragleave", onDragLeave, true);
  document.removeEventListener("dragover", onDragOver, true);
  document.removeEventListener("drop", onDrop, true);
});

const teleportDisabled = computed(() => !to && !fixed);

defineExpose({ onFiles });
</script>

<template>
  <Teleport :to="to || 'body'" :disabled="teleportDisabled">
    <Transition name="fade">
      <div
        v-if="dragCounter > 0"
        class="pointer-events-none inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-white/60 backdrop-blur-xs"
        :class="fixed ? 'fixed' : 'absolute'">
        <div class="absolute inset-3 rounded-2xl border-2 border-dashed border-black/20" />
        <div class="flex size-16 items-center justify-center rounded-full bg-white shadow-md">
          <UIcon name="i-akar-icons-cloud-upload" class="size-8 text-black/50" />
        </div>
        <p class="text-sm font-semibold text-black/60">Dosyaları buraya bırak</p>
        <p class="text-xs text-black/35">Maksimum dosya boyutu 1MB</p>
      </div>
    </Transition>
  </Teleport>
</template>
