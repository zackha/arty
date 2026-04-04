<script setup lang="ts">
import { toast } from "vue-sonner";

const props = defineProps<{
  modelValue: boolean;
  organizationName: string;
}>();

const emit = defineEmits<{
  (e: "deleted"): void;
  (e: "update:modelValue", value: boolean): void;
}>();

const { signOut } = useAuth();
const { deleteOrganization } = useWorkspace();

const deleting = ref(false);

const deleteAccount = async () => {
  if (deleting.value) return;

  deleting.value = true;

  try {
    await deleteOrganization();
    await signOut();
    emit("update:modelValue", false);
    emit("deleted");
    await navigateTo("/login");
  } catch (error: any) {
    toast.error(error?.data?.statusMessage || error?.data?.message || error?.statusMessage || error?.message || "Bir hata oluştu.");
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
        <header class="space-y-2 border-b border-black/10 pb-4">
          <p class="font-semibold text-red-700">Organizasyonu sil</p>
          <p class="text-black/55">
            <strong>{{ organizationName || "Bu organizasyon" }}</strong>
            kalıcı olarak silinecek.
          </p>
          <p class="text-black/45">Bu işlem kullanıcıları, takımları, talepleri, mesajları ve ilişkili dosyaları geri alınamaz şekilde kaldırır.</p>
        </header>

        <div class="rounded-2xl border border-red-200 bg-red-50/60 px-4 py-3 text-red-700">Bu işlem geri alınamaz.</div>

        <div class="flex justify-end gap-3">
          <button
            type="button"
            class="rounded-lg border border-black/10 px-3 py-2 text-black/70 disabled:opacity-50"
            :disabled="deleting"
            @click="emit('update:modelValue', false)">
            Vazgeç
          </button>
          <button type="button" class="rounded-lg bg-red-600 px-3 py-2 text-white disabled:opacity-50" :disabled="deleting" @click="deleteAccount">
            {{ deleting ? "Siliniyor" : "Kalıcı olarak sil" }}
          </button>
        </div>
      </section>
    </template>
  </UModal>
</template>
