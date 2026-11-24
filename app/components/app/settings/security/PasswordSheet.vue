<script setup lang="ts">
// Changing one's own password, as macOS asks for a new one: typed twice in a grouped form, at least 8 characters as
// sign-in asks for. A mismatch shows once the second is as long as the first; Caps Lock is pointed out while typing.
const open = defineModel<boolean>("open", { required: true });

const { updatePassword } = useAuth();

const password = ref("");
const repeat = ref("");
const saving = ref(false);
const capsLock = ref(false);

const mismatch = computed(() => repeat.value.length >= password.value.length && repeat.value !== password.value);
const canSubmit = computed(() => password.value.length >= 8 && password.value === repeat.value && !saving.value);

watch(open, () => {
  password.value = "";
  repeat.value = "";
  capsLock.value = false;
});

const updateCapsLock = (event: KeyboardEvent) => (capsLock.value = event.getModifierState?.("CapsLock") ?? false);

const save = async () => {
  if (!canSubmit.value) return;
  saving.value = true;
  const result = await updatePassword(password.value).finally(() => (saving.value = false));
  if (!result.ok) return push.error(result.message || "Bir hata oluştu.");
  open.value = false;
  push.success("Şifre güncellendi.");
};
</script>

<template>
  <AppSettingsSharedSheet v-model:open="open" title="Şifreyi değiştir" description="Arty'ye girerken bu şifreyi kullanacaksın." narrow prevent-auto-focus>
    <form id="password-form" @submit.prevent="save" @keydown="updateCapsLock" @keyup="updateCapsLock">
      <AppSettingsSharedGroup>
        <AppSettingsSharedRow as="label" label="Yeni şifre">
          <input v-model="password" type="password" autocomplete="new-password" class="settings-field" placeholder="En az 8 karakter" />
        </AppSettingsSharedRow>
        <AppSettingsSharedRow as="label" label="Tekrar">
          <input v-model="repeat" type="password" autocomplete="new-password" class="settings-field" placeholder="Yeniden yaz" />
        </AppSettingsSharedRow>

        <template v-if="(repeat && mismatch) || capsLock" #footer>
          <span v-if="repeat && mismatch" class="text-red-600">Şifreler aynı değil.</span>
          <span v-else>Caps Lock açık.</span>
        </template>
      </AppSettingsSharedGroup>
    </form>

    <template #actions>
      <button type="button" class="push-button" @click="open = false">Vazgeç</button>
      <button type="submit" form="password-form" class="push-button push-button-default" :disabled="!canSubmit">Şifreyi değiştir</button>
    </template>
  </AppSettingsSharedSheet>
</template>
