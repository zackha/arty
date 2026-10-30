<script setup lang="ts">
const props = defineProps<{
  userId: string;
  users: WorkspaceUser[];
}>();

const emit = defineEmits<{
  (e: "removed"): void;
}>();

const open = defineModel<boolean>("open", { default: false });

const { deactivateUser } = useWorkspace();

const reassignTo = ref<string>();
const submitting = ref(false);

const fullName = (user?: WorkspaceUser) => `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim();
const userById = (id?: string) => props.users.find((user) => user.auth_user_id === id);

// Kept from when the dialog opened: once removed, they are no longer in the list while it closes.
const name = ref("");
const items = computed(() => props.users.filter((user) => user.auth_user_id !== props.userId).map((user) => ({ label: fullName(user), value: user.auth_user_id })));

watch(open, (isOpen) => {
  reassignTo.value = undefined;
  if (isOpen) name.value = fullName(userById(props.userId));
});

const remove = async () => {
  if (!reassignTo.value || submitting.value) return;
  submitting.value = true;
  try {
    await deactivateUser(props.userId, reassignTo.value);
    push.success("Kullanıcı organizasyondan çıkarıldı.");
    open.value = false;
    emit("removed");
  } catch (error: any) {
    push.error(error?.data?.statusMessage || error?.data?.message || error?.message || "Kullanıcı çıkarılamadı.");
  } finally {
    submitting.value = false;
  }
};
</script>

<template>
  <UModal v-model:open="open" :ui="{ content: 'max-w-sm' }">
    <template #content>
      <section class="flex flex-col gap-4 p-5">
        <header class="flex items-start justify-between gap-3">
          <p class="font-semibold">{{ name }} organizasyondan çıkarılsın mı?</p>
          <button
            type="button"
            class="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-black/5 text-black/40 hover:bg-black/10 hover:text-black"
            @click="open = false">
            <UIcon name="i-lucide-x" class="size-3.5" />
          </button>
        </header>

        <p class="text-sm text-black/60">Açık talepleri seçtiğin kişiye devredilir. Geçmişi korunur; istersen Pasif üyeler'den geri alabilirsin.</p>

        <USelectMenu
          v-model="reassignTo"
          value-key="value"
          :items="items"
          :search-input="{ placeholder: 'Kullanıcı ara...' }"
          placeholder="Devralacak kişiyi seç"
          :content="{ align: 'start' }"
          class="w-full">
          <template #leading="{ ui }">
            <UiAvatar
              v-if="reassignTo"
              :path="userById(reassignTo)?.avatar_path"
              :name="fullName(userById(reassignTo))"
              :class="ui.leadingAvatar()"
              :size="ui.leadingAvatarSize()" />
          </template>
          <template #item-leading="{ item }">
            <UiAvatar :path="userById(item.value)?.avatar_path" :name="item.label" size="2xs" />
          </template>
        </USelectMenu>

        <div class="flex justify-end gap-2">
          <button type="button" class="button bg-black/40 px-3.5" @click="open = false">İptal</button>
          <button type="button" class="button bg-red-600 px-3.5" :disabled="!reassignTo || submitting" @click="remove">
            <span class="btn-label" :class="{ loading: submitting }">Çıkar</span>
            <UiSpinner class="btn-loader size-4" :class="{ loading: submitting }" />
          </button>
        </div>
      </section>
    </template>
  </UModal>
</template>
