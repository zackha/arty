<script setup lang="ts">
import { $fetch } from "ofetch";
import { computed, ref, watch } from "vue";
import { toast } from "vue-sonner";

import { useFileStorage } from "../../composables/useFileStorage";
import { useMessages } from "../../composables/useMessages";
import { useWorkspace } from "../../composables/useWorkspace";

const props = defineProps<{
  modelValue: boolean;
}>();

const emit = defineEmits<{
  (e: "update:modelValue", value: boolean): void;
  (e: "refresh"): void;
}>();

const { me, users: workspaceUsers } = useWorkspace();
const { removeFromBucket, uploadChatThreadIcon } = useFileStorage();
const { iconBucket, activeId, meId, activeThread, name, title, isGroupThread, patchThread } = useMessages();

const settingsTitle = ref("");
const settingsIcon = ref<File | null>(null);
const settingsIconRemoved = ref(false);
const settingsUserId = ref("");

const orgId = computed(() => me.value?.org_id ?? "");
const participantIds = computed(() => new Set([meId.value, ...(activeThread.value?.participant_user_ids ?? [])].filter(Boolean)));
const groupUsers = computed(() => workspaceUsers.value.filter((user: WorkspaceUser) => participantIds.value.has(user.auth_user_id)));
const availableUsers = computed(() => workspaceUsers.value.filter((user: WorkspaceUser) => !participantIds.value.has(user.auth_user_id)));
const canManage = computed(() => activeThread.value?.created_by === meId.value);
const showError = (error: any) => toast.error(error?.data?.statusMessage || error?.data?.message || error?.statusMessage || error?.message || "Bir hata oluştu.");

watch(
  () => props.modelValue,
  (value) => {
    if (value) settingsTitle.value = activeThread.value?.title || "";
    settingsIcon.value = null;
    settingsIconRemoved.value = false;
    settingsUserId.value = "";
  },
);
const saveSettings = async () => {
  const id = activeId.value;
  if (!id || !isGroupThread(activeThread.value)) return;
  const titleValue = settingsTitle.value.trim();
  const prevIcon = activeThread.value?.icon_path || null;
  const iconChanged = !!settingsIcon.value || settingsIconRemoved.value;
  const iconPath = !iconChanged ? prevIcon : settingsIcon.value && orgId.value ? await uploadChatThreadIcon(orgId.value, settingsIcon.value, id) : null;
  const body = { ...(titleValue ? { title: titleValue } : {}), ...(iconChanged ? { iconPath } : {}) };
  if (!Object.keys(body).length) return;
  await $fetch(`/api/chat/threads/${id}`, { method: "PATCH", body });
  patchThread(id, { ...(titleValue ? { title: titleValue, display_title: titleValue } : {}), ...(iconChanged ? { icon_path: iconPath } : {}) });
  if (prevIcon && prevIcon !== iconPath) await removeFromBucket(iconBucket, [prevIcon]).catch(() => {});
  settingsIcon.value = null;
  settingsIconRemoved.value = false;
};

const addUser = async () => {
  if (!activeId.value || !settingsUserId.value) return;
  try {
    await $fetch(`/api/chat/threads/${activeId.value}/participants`, { method: "POST", body: { userId: settingsUserId.value } });
    settingsUserId.value = "";
    emit("refresh");
  } catch (error) {
    showError(error);
  }
};

const removeUser = async (userId: string) => {
  if (!activeId.value || !confirm("Bu kullanıcı gruptan çıkarılsın mı?")) return;
  try {
    await $fetch(`/api/chat/threads/${activeId.value}/participants/${userId}`, { method: "DELETE" });
    emit("refresh");
  } catch (error) {
    showError(error);
  }
};

const leaveGroup = async () => {
  if (!activeId.value || !confirm("Gruptan ayrılmak istiyor musun?")) return;
  try {
    await $fetch(`/api/chat/threads/${activeId.value}/participants/${meId.value}`, { method: "DELETE" });
    emit("update:modelValue", false);
    emit("refresh");
  } catch (error) {
    showError(error);
  }
};
</script>

<template>
  <UModal :open="modelValue" :ui="{ content: 'max-w-md overflow-hidden ring-0', overlay: 'bg-black/10' }" @update:open="emit('update:modelValue', $event)">
    <template #content>
      <section v-if="activeThread" class="space-y-4 p-5">
        <header class="flex items-center justify-between">
          <p class="font-semibold">Grup ayarlari</p>
          <button type="button" class="inline-flex size-9 items-center justify-center hover:bg-black/5" @click="emit('update:modelValue', false)">
            <UIcon name="i-akar-icons-cross" class="size-4" />
          </button>
        </header>

        <label class="flex flex-col gap-1 border border-black/10 p-3">
          <span class="text-xs text-black/45">Grup adı</span>
          <div class="flex gap-2">
            <input v-model="settingsTitle" class="min-w-0 flex-1 outline-none" placeholder="Grup adı" />
            <button
              class="border border-black bg-black px-3 text-sm text-white disabled:opacity-50"
              :disabled="!settingsTitle.trim() && !settingsIcon && !settingsIconRemoved"
              @click="saveSettings">
              Kaydet
            </button>
          </div>
        </label>

        <div class="border border-black/10 p-3">
          <div class="mb-2 text-xs text-black/45">Grup ikonu</div>
          <AppProfileAvatarSection
            v-model:selected-file="settingsIcon"
            v-model:remove-avatar="settingsIconRemoved"
            :avatar-path="activeThread.icon_path"
            :name="title(activeThread)"
            :bucket="iconBucket"
            preview-alt="Grup ikonu"
            select-label="Ikon sec"
            remove-label="Ikonu kaldir" />
        </div>

        <div class="space-y-2">
          <div class="font-medium">Uyeler</div>
          <div v-for="user in groupUsers" :key="user.auth_user_id" class="flex items-center justify-between border border-black/10 px-3 py-2 text-sm">
            <div>{{ name(user) }}</div>
            <button v-if="canManage && user.auth_user_id !== meId" class="text-black/45 transition hover:text-black" @click="removeUser(user.auth_user_id)">Cikar</button>
          </div>
        </div>

        <div v-if="canManage" class="flex gap-2">
          <select v-model="settingsUserId" class="h-10 min-w-0 flex-1 border border-black/10 px-3 text-sm">
            <option value="">Kullanıcı seç</option>
            <option v-for="user in availableUsers" :key="user.auth_user_id" :value="user.auth_user_id">{{ name(user) }}</option>
          </select>
          <button class="border border-black bg-black px-3 text-sm text-white disabled:opacity-50" :disabled="!settingsUserId" @click="addUser">Ekle</button>
        </div>

        <div v-if="isGroupThread(activeThread)" class="flex justify-end">
          <button class="text-sm text-black/55 transition hover:text-black" @click="leaveGroup">Gruptan ayril</button>
        </div>
      </section>
    </template>
  </UModal>
</template>
