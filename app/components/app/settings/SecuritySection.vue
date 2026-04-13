<script setup lang="ts">
import { toast } from "vue-sonner";

const { updatePassword } = useAuth();

const saving = ref(false);
const newPassword = ref("");

const canSubmit = computed(() => newPassword.value.length >= 8);

const save = async () => {
  if (!canSubmit.value || saving.value) return;

  saving.value = true;

  try {
    await updatePassword(newPassword.value);
    newPassword.value = "";
    toast.success("Şifre güncellendi.");
  } catch (error: any) {
    toast.error(error?.data?.statusMessage || error?.data?.message || error?.statusMessage || error?.message || "Bir hata oluştu.");
  } finally {
    saving.value = false;
  }
};
</script>

<template>
  <section class="space-y-6">
    <header class="flex items-start justify-between">
      <p class="text-base font-medium">Güvenlik</p>
    </header>

    <div class="flex flex-col space-y-1 rounded-lg border border-black/15 p-2.5">
      <label class="text-black/40"> Şifre güncelle </label>
      <input v-model="newPassword" type="password" autocomplete="new-password" placeholder="Yeni şifre" class="w-full outline-none" @keydown.enter="save" />
    </div>

    <div class="flex justify-end">
      <UButton :loading="saving" :disabled="saving || !canSubmit" class="cursor-pointer font-bold transition" @click="save">Kaydet</UButton>
    </div>
  </section>
</template>
