<!-- app/components/ProfileUpdateModal.vue -->
<script setup lang="ts">
const supabase = useSupabaseClient();
const user = useSupabaseUser();
const { updateMe } = useWorkspaceState();

const props = defineProps<{
  open: boolean;
  me?: { first_name?: string; last_name?: string; avatar_path?: string | null; description?: string | null; org_id?: string } | null;
}>();

const emit = defineEmits<{
  (e: "update:open", v: boolean): void;
  (e: "saved"): void;
}>();

const form = reactive({ firstName: "", lastName: "", avatarPath: "", description: "" });

watchEffect(() => {
  if (!props.open) return;
  form.firstName = props.me?.first_name || "";
  form.lastName = props.me?.last_name || "";
  form.avatarPath = props.me?.avatar_path || "";
  form.description = props.me?.description || "";
});

const avatarUrl = computed(() => {
  if (!form.avatarPath) return "";
  return supabase.storage.from("user-avatars").getPublicUrl(form.avatarPath).data.publicUrl;
});

const uploadAvatar = async (file: File) => {
  const uid = user.value?.id;
  const orgId = props.me?.org_id;
  if (!uid) throw new Error("Not logged in");
  if (!orgId) throw new Error("Missing org id");

  const ext = file.name.split(".").pop()?.toLowerCase() || "png";
  const path = `${orgId}/${uid}/avatar.${ext}`;

  const { error } = await supabase.storage.from("user-avatars").upload(path, file, {
    upsert: true,
    contentType: file.type,
  });

  if (error) throw error;

  form.avatarPath = path;
};

const deleteAvatar = async () => {
  if (!form.avatarPath) return;

  const { error } = await supabase.storage.from("user-avatars").remove([form.avatarPath]);
  if (error) throw error;

  form.avatarPath = "";
};

const save = async () => {
  await updateMe({ ...form });
  emit("update:open", false);
  emit("saved");
};
</script>

<template>
  <UModal :open="open" @update:open="emit('update:open', $event)" title="Profili güncelle" description="Ad, soyad ve avatarını güncelle.">
    <template #body>
      <div class="space-y-2">
        <input v-model="form.firstName" placeholder="Ad" class="w-full border border-black/20 px-3 py-1 outline-none" />
        <input v-model="form.lastName" placeholder="Soyad" class="w-full border border-black/20 px-3 py-1 outline-none" />

        <div class="flex items-center justify-between gap-2">
          <input
            type="file"
            accept="image/*"
            class="w-full border border-black/20 px-3 py-1 outline-none"
            @change="
              (e) => {
                const f = (e.target as HTMLInputElement).files?.[0];
                if (f) uploadAvatar(f);
                (e.target as HTMLInputElement).value = '';
              }
            "
          />
          <button v-if="form.avatarPath" class="px-2 py-1 hover:underline cursor-pointer" @click="deleteAvatar">Sil</button>
        </div>

        <img v-if="avatarUrl" :src="avatarUrl" alt="Avatar" class="h-10 w-10 object-cover border border-black/10" />

        <input v-model="form.description" placeholder="Açıklama" class="w-full border border-black/20 px-3 py-1 outline-none" />
      </div>
    </template>

    <template #footer>
      <div class="flex justify-end gap-2">
        <button class="px-2 py-1 underline" @click="emit('update:open', false)">Vazgeç</button>
        <button class="bg-red-600 px-2 py-1 text-white hover:bg-red-500" @click="save">Kaydet</button>
      </div>
    </template>
  </UModal>
</template>
