<script setup lang="ts">
const supabase = useSupabaseClient();
const { me, updateMe } = useWorkspace();

const props = defineProps<{ modelValue: boolean }>();
const emit = defineEmits<{ (e: "update:modelValue", v: boolean): void }>();

const saving = ref(false);
const fileInput = ref<HTMLInputElement | null>(null);
const selectedFile = ref<File | null>(null);
const previewUrl = ref("");

const MAX_SIZE = 5 * 1024 * 1024;
const VALID_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const form = reactive({ firstName: "", lastName: "", description: "", avatarPath: "" });

watch(
  () => props.modelValue,
  (open) => {
    if (!open) return;
    form.firstName = me.value?.first_name ?? "";
    form.lastName = me.value?.last_name ?? "";
    form.description = me.value?.description ?? "";
    form.avatarPath = me.value?.avatar_path ?? "";
    selectedFile.value = null;
    previewUrl.value = "";
  },
  { immediate: true },
);

const avatarUrl = computed(() => {
  if (previewUrl.value) return previewUrl.value;
  if (!form.avatarPath) return "";
  return supabase.storage.from("user-avatars").getPublicUrl(form.avatarPath).data.publicUrl;
});

const chooseAvatar = () => fileInput.value?.click();

const onFileChange = (e: Event) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  if (!VALID_TYPES.includes(file.type) || file.size > MAX_SIZE) return;

  selectedFile.value = file;
  previewUrl.value && URL.revokeObjectURL(previewUrl.value);
  previewUrl.value = URL.createObjectURL(file);
  (e.target as HTMLInputElement).value = "";
};

const save = async () => {
  if (saving.value) return;
  saving.value = true;

  try {
    let newAvatarPath = form.avatarPath;
    const oldAvatar = me.value?.avatar_path ?? "";

    if (selectedFile.value) {
      const uid = me.value?.auth_user_id;
      const orgId = me.value?.org_id;
      if (uid && orgId) {
        const ext = selectedFile.value.name.split(".").pop()?.toLowerCase() || "png";
        newAvatarPath = `${orgId}/${uid}/avatar.${ext}`;

        const { error: uploadError } = await supabase.storage.from("user-avatars").upload(newAvatarPath, selectedFile.value, { upsert: true });

        if (uploadError) throw uploadError;
      }
    }

    await updateMe({
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      description: form.description.trim(),
      avatarPath: newAvatarPath,
    });

    if (selectedFile.value && oldAvatar && oldAvatar !== newAvatarPath) {
      await supabase.storage.from("user-avatars").remove([oldAvatar]);
    }

    emit("update:modelValue", false);
  } finally {
    saving.value = false;
  }
};
</script>

<template>
  <UModal :open="modelValue" @update:open="$emit('update:modelValue', $event)" :ui="{ content: 'rounded-xl ring-0', overlay: 'backdrop-blur-sm bg-elevated/10' }">
    <template #content>
      <div class="p-6 space-y-6">
        <h2 class="text-sm font-semibold">Profili düzenle</h2>

        <div class="flex gap-4 items-center">
          <div class="w-16 h-16 rounded-full bg-black/10 overflow-hidden">
            <img v-if="avatarUrl" :src="avatarUrl" class="w-full h-full object-cover" />
          </div>

          <div>
            <input ref="fileInput" type="file" accept="image/jpeg,image/png,image/webp,image/gif" class="hidden" @change="onFileChange" />
            <button class="px-3 py-1.5 border rounded text-xs" @click="chooseAvatar">Avatar Seç</button>
            <p class="text-xs text-black/40 mt-1">JPG/PNG/WEBP/GIF · Max 5MB</p>
          </div>
        </div>

        <div class="space-y-3">
          <input v-model="form.firstName" placeholder="Ad" class="w-full border rounded px-3 py-2 text-sm" />
          <input v-model="form.lastName" placeholder="Soyad" class="w-full border rounded px-3 py-2 text-sm" />
          <textarea v-model="form.description" placeholder="Açıklama" rows="3" class="w-full border rounded px-3 py-2 text-sm resize-none" />
        </div>

        <div class="flex justify-end gap-2">
          <button class="px-4 py-2 border rounded text-sm" :disabled="saving" @click="$emit('update:modelValue', false)">İptal</button>

          <button class="px-4 py-2 bg-black text-white rounded text-sm" :disabled="saving" @click="save">
            {{ saving ? "Kaydediliyor…" : "Kaydet" }}
          </button>
        </div>
      </div>
    </template>
  </UModal>
</template>
