<script lang="ts">
const activeStack: symbol[] = [];
</script>

<script setup lang="ts">
const files = defineModel<File[]>({ required: true });
const { to, fixed = false } = defineProps<{ to?: string; fixed?: boolean }>();

const { useAttachmentDropzone } = useFileStorage();
const { dragCounter, onFiles, onPaste, onDragEnter: _enter, onDragLeave: _leave, onDragOver: _over, onDrop: _drop } = useAttachmentDropzone(files);

const id = Symbol();
const isTop = () => activeStack[activeStack.length - 1] === id;
const scopeEl = () => (to ? document.querySelector(to) : null);

// Boundary components provide this ref to control their own scoped overlay
const dropzoneActive = inject<Ref<boolean> | null>("dropzoneActive", null);
watch(dragCounter, (val) => {
  if (dropzoneActive) dropzoneActive.value = val > 0;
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
  if (dropzoneActive) dropzoneActive.value = false;
  activeStack.splice(activeStack.indexOf(id), 1);
  document.removeEventListener("dragenter", onDragEnter, true);
  document.removeEventListener("dragleave", onDragLeave, true);
  document.removeEventListener("dragover", onDragOver, true);
  document.removeEventListener("drop", onDrop, true);
});

const teleportDisabled = computed(() => !fixed);

defineExpose({ onFiles, onPaste });
</script>

<template>
  <!-- fixed: full-screen overlay teleported to body (e.g. TicketsCreate modal) -->
  <!-- to: drag scope only; boundary component renders the overlay via dropzoneActive -->
  <Teleport to="body" :disabled="teleportDisabled">
    <Transition name="fade">
      <UiDropzoneOverlay v-if="fixed && dragCounter > 0" fixed />
    </Transition>
  </Teleport>
</template>
