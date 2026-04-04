<script setup lang="ts">
const props = defineProps<{
  avatarPath?: string | null;
  src?: string | null;
  firstName?: string;
  lastName?: string;
  name?: string;
  bucket?: "user-avatars" | "org-logos" | "chat-thread-icons" | "ticket-attachments";
  previewAlt?: string;
  selectLabel?: string;
  removeLabel?: string;
}>();

const selectedFile = defineModel<File | null>("selectedFile", { required: true });
const removeAvatar = defineModel<boolean>("removeAvatar", { required: true });
const supabase = useSupabaseClient();

const previewUrl = ref("");

const fullName = computed(() => props.name || `${props.firstName ?? ""} ${props.lastName ?? ""}`.trim());
const avatarSrc = computed(
  () =>
    previewUrl.value ||
    props.src ||
    (!removeAvatar.value && props.avatarPath ? supabase.storage.from(props.bucket || "user-avatars").getPublicUrl(props.avatarPath).data.publicUrl : ""),
);

const clearPreview = () => {
  if (!previewUrl.value) return;
  URL.revokeObjectURL(previewUrl.value);
  previewUrl.value = "";
};

const onFileChange = (file: File) => {
  clearPreview();
  selectedFile.value = file;
  removeAvatar.value = false;
  previewUrl.value = URL.createObjectURL(file);
};

const markAvatarForRemoval = () => {
  clearPreview();
  selectedFile.value = null;
  removeAvatar.value = true;
};

watch(selectedFile, (file) => {
  if (file || !previewUrl.value) return;
  clearPreview();
});

onBeforeUnmount(() => {
  clearPreview();
});
</script>

<template>
  <div class="flex flex-col items-center gap-4 pt-2">
    <UiImageUploadField
      :preview-url="avatarSrc"
      :preview-alt="previewAlt || 'Avatar'"
      :select-label="selectLabel || 'Avatar sec'"
      :remove-label="removeLabel || 'Avatari kaldir'"
      @select="onFileChange"
      @remove="markAvatarForRemoval">
      <template #preview>
        <UiAvatar :src="avatarSrc" :name="fullName" size="3xl" class="size-30 shadow-xl" />
      </template>
    </UiImageUploadField>
  </div>
</template>
