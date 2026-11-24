<script setup lang="ts">
// Taking someone out of the organization: their open tickets go to whoever is picked here, their history stays, and a
// manager can bring them back from Pasif kullanıcılar.
const props = defineProps<{ userId: string }>();

const emit = defineEmits<{ removed: [] }>();

const open = defineModel<boolean>("open", { default: false });

const { activeUsers, deactivateUser } = useWorkspace();

const reassignTo = ref<string>();
const submitting = ref(false);

// Kept from when the sheet opened: once removed, they are no longer in the list while it closes
const name = ref("");
const others = computed(() => activeUsers.value.filter((user) => user.auth_user_id !== props.userId));

watch(open, (isOpen) => {
  reassignTo.value = undefined;
  if (isOpen) name.value = personName(activeUsers.value.find((user) => user.auth_user_id === props.userId));
});

const remove = async () => {
  if (!reassignTo.value || submitting.value) return;
  submitting.value = true;
  try {
    await deactivateUser(props.userId, reassignTo.value);
    push.success("Kullanıcı organizasyondan çıkarıldı.");
    open.value = false;
    emit("removed");
  } catch (error) {
    pushError(error, "Kullanıcı çıkarılamadı.");
  } finally {
    submitting.value = false;
  }
};
</script>

<template>
  <AppSettingsSharedSheet
    v-model:open="open"
    :title="`${name} organizasyondan çıkarılsın mı?`"
    description="Açık talepleri seçtiğin kişiye devredilir. Geçmişi korunur; istersen Pasif kullanıcılar'dan geri alabilirsin.">
    <AppSettingsSharedGroup>
      <AppSettingsSharedRow label="Devralacak kişi">
        <AppSettingsSharedPersonMenu v-model="reassignTo" :users="others" label="Devralacak kişi" />
      </AppSettingsSharedRow>
    </AppSettingsSharedGroup>

    <template #actions>
      <button type="button" class="push-button" @click="open = false">Vazgeç</button>
      <button type="button" class="push-button push-button-destructive" :disabled="!reassignTo || submitting" @click="remove">Çıkar</button>
    </template>
  </AppSettingsSharedSheet>
</template>
