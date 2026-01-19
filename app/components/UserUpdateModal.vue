<!-- app/components/UserUpdateModal.vue -->
<script setup lang="ts">
const props = defineProps<{
  open: boolean;
  userId: string | null;
  users: any[] | null;
}>();

const emit = defineEmits<{
  (e: "update:open", v: boolean): void;
  (e: "saved"): void;
}>();

const form = reactive({ firstName: "", lastName: "", role: "", avatarPath: "", description: "" });

watchEffect(() => {
  const u = props.open ? props.users?.find((u) => u.auth_user_id === props.userId) : null;
  if (!u) return;
  form.firstName = u.first_name;
  form.lastName = u.last_name;
  form.role = u.role;
  form.avatarPath = u.avatar_path || "";
  form.description = u.description || "";
});

const save = async () => {
  await $fetch(`/api/org/users/${props.userId}`, {
    method: "PATCH",
    body: { ...form },
  });

  emit("update:open", false);
  emit("saved");
};
</script>

<template>
  <UModal :open="open" @update:open="emit('update:open', $event)" title="Kullanıcıyı düzenle" description="Ad, soyad ve rol bilgisini güncelle.">
    <template #body>
      <div class="space-y-2">
        <input v-model="form.firstName" placeholder="Ad" class="w-full border border-black/20 px-3 py-1 outline-none" />
        <input v-model="form.lastName" placeholder="Soyad" class="w-full border border-black/20 px-3 py-1 outline-none" />
        <select v-model="form.role" class="w-full border border-black/20 px-3 py-1 outline-none">
          <option value="staff">staff</option>
          <option value="manager">manager</option>
        </select>
        <input v-model="form.avatarPath" placeholder="Avatar URL'si" class="w-full border border-black/20 px-3 py-1 outline-none" />
        <input v-model="form.description" placeholder="Açıklama" class="w-full border border-black/20 px-3 py-1 outline-none" />
      </div>
    </template>

    <template #footer>
      <div class="flex justify-between w-full">
        <button class="px-2 py-1 hover:underline cursor-pointer" @click="emit('update:open', false)">Vazgeç</button>
        <button class="bg-red-600 px-2 py-1 text-white hover:bg-red-500" @click="save">Kaydet</button>
      </div>
    </template>
  </UModal>
</template>
