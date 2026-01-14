<script setup lang="ts">
const props = defineProps<{
  open: boolean;
  me?: { first_name?: string; last_name?: string } | null;
}>();

const emit = defineEmits<{
  (e: "update:open", v: boolean): void;
  (e: "saved"): void;
}>();

const form = reactive({ firstName: "", lastName: "" });

watchEffect(() => {
  if (!props.open) return;
  form.firstName = props.me?.first_name || "";
  form.lastName = props.me?.last_name || "";
});

const save = async () => {
  await $fetch("/api/me", {
    method: "PATCH",
    body: { firstName: form.firstName, lastName: form.lastName },
  });
  emit("update:open", false);
  emit("saved");
};
</script>

<template>
  <UModal :open="open" @update:open="emit('update:open', $event)" title="Profili güncelle" description="Ad ve soyad bilgini güncelle.">
    <template #body>
      <div class="space-y-2">
        <input v-model="form.firstName" placeholder="Ad" class="w-full border border-black/20 px-3 py-1 outline-none" />
        <input v-model="form.lastName" placeholder="Soyad" class="w-full border border-black/20 px-3 py-1 outline-none" />
      </div>
    </template>

    <template #footer>
      <div class="flex justify-end gap-2">
        <button class="px-2 py-1 underline" @click="emit('update:open', false)">Vazgeç</button>
        <button class="bg-red-600 px-2 py-1 text-white hover:bg-red-500" @click="save">Kaydet</button>
      </div>
    </template>
  </UModal>
</template>
