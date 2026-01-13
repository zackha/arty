<script setup lang="ts">
const { data } = useLazyFetch("/api/org/overview");

const name = ref("");
const logoPath = ref("");

watchEffect(() => {
  if (!data.value) return;
  name.value = data.value.organization.name ?? "";
  logoPath.value = data.value.organization.logo_path ?? "";
});

const save = async () => {
  await $fetch("/api/org/update", {
    method: "PATCH",
    body: {
      name: name.value,
      logoPath: logoPath.value || null,
    },
  });
};

useSeoMeta({
  title: computed(() => data.value?.organization.name || ""),
});
</script>

<template>
  <div class="flex justify-center p-3">
    <div class="flex w-full max-w-sm flex-col space-y-2">
      <input v-model="name" placeholder="Organizasyon adı" class="border border-black/20 px-3 py-1 outline-none" />
      <input v-model="logoPath" placeholder="Logo path (opsiyonel)" class="border border-black/20 px-3 py-1 outline-none" />
      <button type="button" class="bg-red-600 px-2 py-1 text-white hover:bg-red-500" @click="save">Kaydet</button>
      <NuxtLink to="/settings" class="underline opacity-80 text-end">Geri</NuxtLink>
    </div>
  </div>
</template>
