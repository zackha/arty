<script setup lang="ts">
const props = defineProps<{
  open: boolean;
  organization?: { name?: string; logo_path?: string };
}>();

const emit = defineEmits<{
  (e: "update:open", v: boolean): void;
  (e: "saved"): void;
}>();

const name = ref("");
const logoPath = ref("");

watchEffect(() => {
  if (!props.open) return;
  name.value = props.organization?.name || "";
  logoPath.value = props.organization?.logo_path || "";
});

const save = async () => {
  await $fetch("/api/org/update", {
    method: "PATCH",
    body: { name: name.value, logoPath: logoPath.value || null },
  });
  emit("update:open", false);
  emit("saved");
};
</script>

<template>
  <UModal :open="open" @update:open="emit('update:open', $event)" title="Organizasyonu güncelle" description="Organizasyon adını ve logo yolunu güncelle.">
    <template #body>
      <div class="space-y-2">
        <input v-model="name" placeholder="Organizasyon adı" class="w-full border border-black/20 px-3 py-1 outline-none" />
        <input v-model="logoPath" placeholder="Logo path (opsiyonel)" class="w-full border border-black/20 px-3 py-1 outline-none" />
      </div>
    </template>

    <template #footer>
      <div class="flex justify-between w-full">
        <button class="px-2 py-1 hover:underline cursor-pointer" @click="emit('update:open', false)">Vazgeç</button>
        <button class="bg-red-600 px-2 py-1 text-white hover:bg-red-500 cursor-pointer" @click="save">Kaydet</button>
      </div>
    </template>
  </UModal>
</template>
