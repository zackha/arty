<script setup lang="ts">
const { updatePassword, signOutEverywhere } = useAuth();
const { confirm } = useConfirm();

const saving = ref(false);
const newPassword = ref("");

const canSubmit = computed(() => newPassword.value.length >= 8);

const save = async () => {
  if (!canSubmit.value || saving.value) return;
  saving.value = true;
  const result = await updatePassword(newPassword.value).finally(() => (saving.value = false));
  if (result.ok) {
    newPassword.value = "";
    push.success("Şifre güncellendi.");
  } else push.error(result.message || "Bir hata oluştu.");
};

const signOutAll = async () => {
  const confirmed = await confirm({
    title: "Tüm cihazlarda oturum kapatılsın mı?",
    description: "Bu cihaz dahil, hesabının açık olduğu her yerden çıkış yapılır. Tekrar giriş yapman gerekecek.",
    confirmText: "Oturumları kapat",
    tone: "danger",
  });
  if (!confirmed) return;
  const result = await signOutEverywhere();
  if (!result.ok) push.error(result.message || "Bir hata oluştu.");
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
      <button class="button bg-blue-500 px-3.5" :disabled="saving || !canSubmit" @click="save">
        <span class="btn-label" :class="{ loading: saving }">Kaydet</span>
        <UiSpinner class="btn-loader size-4" :class="{ loading: saving }" />
      </button>
    </div>

    <button type="button" class="cursor-pointer font-medium text-red-600 hover:underline hover:underline-offset-3" @click="signOutAll">Tüm cihazlardan çıkış yap</button>
  </section>
</template>
