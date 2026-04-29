<script setup lang="ts">
const props = defineProps<{
  modelValue: boolean;
  organizationName: string;
}>();

const emit = defineEmits<{
  (e: "update:modelValue", value: boolean): void;
}>();

const { signOut } = useAuth();
const { me, deleteOrganization } = useWorkspace();

const deleting = ref(false);
const confirmEmail = ref("");

const emailMatches = computed(() => confirmEmail.value.toLowerCase() === me.value?.email?.toLowerCase());

watch(
  () => props.modelValue,
  (open) => {
    if (!open) confirmEmail.value = "";
  },
);

const deleteAccount = async () => {
  if (deleting.value || !emailMatches.value) return;

  deleting.value = true;

  try {
    await deleteOrganization();
    push.success("Organizasyon başarıyla silindi.");
    await signOut();
  } catch (error: any) {
    push.error(error?.data?.statusMessage || error?.data?.message || error?.statusMessage || error?.message || "Bir hata oluştu.");
  } finally {
    deleting.value = false;
  }
};
</script>

<template>
  <UModal
    :open="modelValue"
    title="Organizasyonu sil"
    :description="`${organizationName || 'Bu organizasyon'} ve ilişkili tüm veriler kalıcı olarak silinecek`"
    @update:open="emit('update:modelValue', $event)">
    <template #content>
      <section class="space-y-5 p-5">
        <header class="space-y-2">
          <p class="font-semibold text-red-700">Organizasyonu sil</p>
          <strong>{{ organizationName || "Bu organizasyon" }}</strong>
          kalıcı olarak silinecek.
          <p class="mt-2 mb-4">Bu işlem kullanıcıları, takımları, talepleri, mesajları ve ilişkili dosyaları geri alınamaz şekilde kaldırır.</p>
          <div class="rounded-lg border border-red-400 bg-red-50 px-4 py-3 font-semibold text-red-700">Bu işlem geri alınamaz.</div>
        </header>
        <label class="flex flex-col gap-1 rounded-lg border border-black/15 p-2.5">
          <span class="text-sm text-black/30">Onaylamak için e-posta adresinizi girin</span>
          <input v-model="confirmEmail" type="email" class="w-full font-medium outline-none" autocomplete="off" />
        </label>
        <div class="flex justify-end gap-3">
          <button type="button" class="button bg-black/40 px-3.5" :disabled="deleting" @click="emit('update:modelValue', false)">Vazgeç</button>
          <button type="button" class="button bg-red-600 px-3.5" :disabled="deleting || !emailMatches" @click="deleteAccount">
            <span class="btn-label" :class="{ loading: deleting }">Kalıcı olarak sil</span>
            <UiSpinner class="btn-loader size-4" :class="{ loading: deleting }" />
          </button>
        </div>
      </section>
    </template>
  </UModal>
</template>
