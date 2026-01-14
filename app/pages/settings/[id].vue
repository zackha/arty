<script setup lang="ts">
const { id } = useRoute().params;

const { data } = useLazyFetch("/api/org/overview", { default: () => null });

const firstName = ref("");
const lastName = ref("");
const role = ref("");

watchEffect(() => {
  const u = data.value?.users.find((u: any) => u.auth_user_id === id);
  if (!u) return;
  firstName.value = u.first_name;
  lastName.value = u.last_name;
  role.value = u.role;
});

useSeoMeta({
  title: computed(() => `${firstName.value} ${lastName.value}`.trim() || ""),
});

const save = () =>
  $fetch("/api/org/users/update", {
    method: "PATCH",
    body: {
      authUserId: id,
      firstName: firstName.value,
      lastName: lastName.value,
      role: role.value,
    },
  });
</script>

<template>
  <div class="flex flex-col space-y-3 p-3 items-center justify-center">
    <div class="flex flex-col space-y-2">
      <input v-model="firstName" placeholder="Ad" class="border border-black/20 px-3 py-1 outline-none" />
      <input v-model="lastName" placeholder="Soyad" class="border border-black/20 px-3 py-1 outline-none" />

      <select v-model="role" class="border border-black/20 px-3 py-1 outline-none">
        <option value="staff">staff</option>
        <option value="manager">manager</option>
      </select>

      <button type="submit" class="bg-red-600 px-2 py-1 text-white hover:bg-red-500" @click="save">Kaydet</button>
      <NuxtLink to="/settings" class="underline opacity-80 text-end">Geri</NuxtLink>
    </div>
  </div>
</template>
