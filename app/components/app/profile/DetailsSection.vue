<script setup lang="ts">
defineProps<{
  mode: AppProfileMode;
}>();

const firstName = defineModel<string>("firstName", { required: true });
const lastName = defineModel<string>("lastName", { required: true });
const email = defineModel<string>("email", { required: true });
const role = defineModel<AppRole>("role", { required: true });
const description = defineModel<string>("description", { required: true });
const newPassword = defineModel<string>("newPassword", { default: "" });
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-col space-y-1 rounded-lg border border-black/15 p-2.5">
      <label class="text-black/40"> Ad </label>
      <input v-model="firstName" placeholder="İsim" class="w-full outline-none" />
    </div>

    <div class="flex flex-col space-y-1 rounded-lg border border-black/15 p-2.5">
      <label class="text-black/40"> Soyad </label>
      <input v-model="lastName" placeholder="Soyisim" class="w-full outline-none" />
    </div>

    <div class="flex flex-col space-y-1 rounded-lg border border-black/15 p-2.5">
      <label class="text-black/40"> E-posta </label>
      <input v-model="email" type="email" :readonly="mode === 'self'" :disabled="mode === 'self'" placeholder="ornek@firma.com" class="w-full outline-none" />
    </div>

    <div v-if="mode !== 'self'" class="flex flex-col space-y-1 rounded-lg border border-black/15 p-2.5">
      <label class="text-black/40"> Rol </label>
      <USelect v-model="role" :items="['staff', 'manager']" variant="none" :ui="{ base: 'p-0 rounded-none', item: '' }" class="w-full" />
    </div>

    <div class="flex flex-col space-y-1 rounded-lg border border-black/15 p-2.5">
      <label class="text-black/40"> İş Tanımı </label>
      <input v-model="description" placeholder="İş ünvanınız" class="w-full outline-none" />
    </div>

    <div v-if="mode !== 'create'" class="flex flex-col space-y-1 rounded-lg border border-black/15 p-2.5">
      <label class="text-black/40"> Şifre güncelle </label>
      <input v-model="newPassword" type="password" autocomplete="new-password" placeholder="Yeni şifre" class="w-full outline-none" />
    </div>
  </div>
</template>
