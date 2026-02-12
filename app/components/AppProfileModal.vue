<script setup lang="ts">
const supabase = useSupabaseClient();
const { me, updateMe } = useWorkspace();

const props = defineProps<{ modelValue: boolean }>();
const emit = defineEmits<{ (e: "update:modelValue", v: boolean): void }>();

const saving = ref(false);
const fileInput = ref<HTMLInputElement | null>(null);
const selectedFile = ref<File | null>(null);
const previewUrl = ref("");
const removeAvatar = ref(false);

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
    removeAvatar.value = false;
  },
  { immediate: true },
);

const avatarUrl = computed(() => {
  if (previewUrl.value) return previewUrl.value;
  if (!removeAvatar.value && form.avatarPath) {
    return supabase.storage.from("user-avatars").getPublicUrl(form.avatarPath).data.publicUrl;
  }
  return "";
});

const chooseAvatar = () => fileInput.value?.click();

const onFileChange = (e: Event) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  if (!VALID_TYPES.includes(file.type) || file.size > MAX_SIZE) return;

  selectedFile.value = file;
  removeAvatar.value = false;
  previewUrl.value && URL.revokeObjectURL(previewUrl.value);
  previewUrl.value = URL.createObjectURL(file);
  (e.target as HTMLInputElement).value = "";
};

const markAvatarForRemoval = () => {
  selectedFile.value = null;
  previewUrl.value = "";
  removeAvatar.value = true;
};

const save = async () => {
  if (saving.value) return;
  saving.value = true;

  try {
    let newAvatarPath = form.avatarPath;
    const oldAvatar = me.value?.avatar_path ?? "";

    // Yeni avatar seçildiyse upload
    if (selectedFile.value) {
      const uid = me.value?.auth_user_id;
      const orgId = me.value?.org_id;
      if (uid && orgId) {
        const ext = selectedFile.value.name.split(".").pop()?.toLowerCase() || "png";
        newAvatarPath = `${orgId}/${uid}/avatar.${ext}`;

        await supabase.storage.from("user-avatars").upload(newAvatarPath, selectedFile.value, { upsert: true });
      }
    }

    // Avatar silme işaretliyse path boş
    if (removeAvatar.value) newAvatarPath = "";

    await updateMe({
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      description: form.description.trim(),
      avatarPath: newAvatarPath,
    });

    // Eski avatarı sil
    if (oldAvatar && oldAvatar !== newAvatarPath) {
      await supabase.storage.from("user-avatars").remove([oldAvatar]);
    }

    emit("update:modelValue", false);
  } finally {
    saving.value = false;
  }
};
</script>

<template>
  <UModal :open="modelValue" @update:open="$emit('update:modelValue', $event)" :ui="{ content: 'rounded-3xl ring-0 w-96', overlay: 'backdrop-blur-sm bg-elevated/10' }">
    <template #content>
      <div class="p-6 space-y-6">
        <p class="font-semibold">Profil düzenle</p>

        <!-- Avatar -->
        <div class="flex pt-2 flex-col gap-4 items-center">
          <div class="relative group mb-6">
            <UAvatar :src="avatarUrl" :alt="`${form.firstName} ${form.lastName}`" size="3xl" class="size-30 shadow-xl" />
            <input ref="fileInput" type="file" accept="image/jpeg,image/png,image/webp,image/gif" class="hidden" @change="onFileChange" />
            <div class="absolute bottom-0 right-0">
              <UPopover :content="{ side: 'bottom', align: 'start' }" :ui="{ content: 'rounded-xl ring-0 shadow-lg border border-black/10 bg-white p-1' }">
                <button type="button" class="shadow-md cursor-pointer inline-flex p-1.5 rounded-full bg-white">
                  <UIcon name="i-akar-icons-pencil" class="size-3.5" />
                </button>

                <template #content="{ close }">
                  <div class="flex flex-col min-w-40">
                    <button
                      type="button"
                      class="flex items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-black/5 transition"
                      @click="
                        chooseAvatar();
                        close();
                      "
                    >
                      <UIcon name="i-akar-icons-camera" class="size-3" />
                      <span>Avatar sec</span>
                    </button>
                    <button
                      v-if="avatarUrl"
                      type="button"
                      class="flex items-center gap-2 rounded-lg px-2.5 py-2 text-red-600 hover:bg-red-50 transition"
                      @click="
                        markAvatarForRemoval();
                        close();
                      "
                    >
                      <UIcon name="i-akar-icons-trash-can" class="size-3" />
                      <span>Avatari kaldir</span>
                    </button>
                  </div>
                </template>
              </UPopover>
            </div>
          </div>
        </div>

        <div class="space-y-4">
          <!-- Name Row -->
          <div class="border border-black/15 p-2.5 flex flex-col space-y-1 rounded-lg">
            <label class="text-black/40"> Ad </label>
            <UInput v-model="form.firstName" variant="none" :ui="{ base: 'p-0 rounded-none' }" placeholder="Adınız" class="w-full" />
          </div>

          <div class="border border-black/15 p-2.5 flex flex-col space-y-1 rounded-lg">
            <label class="text-black/40"> Soyad </label>
            <UInput v-model="form.lastName" variant="none" :ui="{ base: 'p-0 rounded-none' }" placeholder="Soyadınız" class="w-full" />
          </div>

          <!-- Description -->
          <div class="border border-black/15 p-2.5 flex flex-col space-y-1 rounded-lg">
            <label class="text-black/40"> İş Tanımı </label>
            <UInput v-model="form.description" variant="none" :ui="{ base: 'p-0 rounded-none' }" placeholder="İş ünvanınız" class="w-full" />
          </div>

          <p class="text-black/30 text-center">Kullanıcı bilgileriniz sistem genelinde ticket ve mesajlarda görünür.</p>
        </div>

        <!-- Footer -->
        <div class="flex gap-3 justify-end">
          <UButton variant="ghost" color="neutral" :disabled="saving" @click="$emit('update:modelValue', false)" class="text-xs cursor-pointer transition">
            <span class="mt-0.5"> İptal </span>
          </UButton>
          <UButton :loading="saving" :disabled="saving" @click="save" class="font-bold text-xs cursor-pointer transition">
            <span class="mt-0.5">{{ saving ? "Kaydediliyor…" : "Kaydet" }}</span>
          </UButton>
        </div>
      </div>
    </template>
  </UModal>
</template>
