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

const firstName = ref("");
const lastName = ref("");
const role = ref("");

watchEffect(() => {
  const u = props.open ? props.users?.find((u) => u.auth_user_id === props.userId) : null;
  if (!u) return;
  firstName.value = u.first_name;
  lastName.value = u.last_name;
  role.value = u.role;
});

const save = async () => {
  await $fetch("/api/org/users/update", {
    method: "PATCH",
    body: { authUserId: props.userId, firstName: firstName.value, lastName: lastName.value, role: role.value },
  });
  emit("update:open", false);
  emit("saved");
};
</script>

<template>
  <UModal :open="open" @update:open="emit('update:open', $event)" title="Kullanıcıyı düzenle" description="Ad, soyad ve rol bilgisini güncelle.">
    <template #body>
      <div class="space-y-2">
        <input v-model="firstName" placeholder="Ad" class="w-full border border-black/20 px-3 py-1 outline-none" />
        <input v-model="lastName" placeholder="Soyad" class="w-full border border-black/20 px-3 py-1 outline-none" />
        <select v-model="role" class="w-full border border-black/20 px-3 py-1 outline-none">
          <option value="staff">staff</option>
          <option value="manager">manager</option>
        </select>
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
