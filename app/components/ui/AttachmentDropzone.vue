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
const scopeEl = () => (to ? document.querySelector(to) : null);

const dragzoneActive = inject<Ref<boolean> | null>("dragzoneActive", null);

watch(dragCounter, (val) => {
  if (to && dragzoneActive) dragzoneActive.value = val > 0;
});

const onDragEnter = (e: DragEvent) => {
  if (!isTop()) return;
  const scope = scopeEl();
  if (scope) {
    if (scope.contains(e.target as Node) && !scope.contains(e.relatedTarget as Node)) _enter(e);
  } else {
    _enter(e);
  }
};
const onDragLeave = (e: DragEvent) => {
  if (!isTop()) return;
  const scope = scopeEl();
  if (scope) {
    if (scope.contains(e.target as Node) && !scope.contains(e.relatedTarget as Node)) _leave();
  } else {
    _leave();
  }
};
const onDragOver = (e: DragEvent) => {
  if (!isTop()) return;
  const scope = scopeEl();
  if (scope && !scope.contains(e.target as Node)) return;
  _over(e);
};
const onDrop = (e: DragEvent) => {
  if (!isTop()) return;
  const scope = scopeEl();
  if (scope && !scope.contains(e.target as Node)) return;
  _drop(e);
};

onMounted(() => {
  activeStack.push(id);
  document.addEventListener("dragenter", onDragEnter, true);
  document.addEventListener("dragleave", onDragLeave, true);
  document.addEventListener("dragover", onDragOver, true);
  document.addEventListener("drop", onDrop, true);
});

onUnmounted(() => {
  if (to && dragzoneActive) dragzoneActive.value = false;
  activeStack.splice(activeStack.indexOf(id), 1);
  document.removeEventListener("dragenter", onDragEnter, true);
  document.removeEventListener("dragleave", onDragLeave, true);
  document.removeEventListener("dragover", onDragOver, true);
  document.removeEventListener("drop", onDrop, true);
});

const teleportDisabled = computed(() => !fixed);

defineExpose({ onFiles });
</script>

<template>
  <!-- `to` prop: overlay is handled by the boundary component via provide/inject -->
  <!-- `fixed` prop: full-screen overlay teleported to body -->
  <!-- neither: inline absolute overlay -->
  <Teleport to="body" :disabled="teleportDisabled">
    <Transition name="fade">
      <div v-if="dragCounter > 0 && to!" class="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-white/90 backdrop-blur-xs">
        <div class="absolute inset-3 rounded-2xl border-2 border-dashed border-black/20" />
        <div class="flex size-16 items-center justify-center rounded-full bg-white shadow-md">
          <UIcon name="i-akar-icons-cloud-upload" class="size-8 text-black/70" />
        </div>
        <p class="text-sm font-semibold text-black">Dosyaları buraya bırak</p>
        <p class="text-xs text-black/60">Maksimum dosya boyutu 1MB</p>
      </div>
    </Transition>
  </Teleport>
</template>
