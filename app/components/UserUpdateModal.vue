<!-- app/components/UserUpdateModal.vue -->
<script setup lang="ts">
const supabase = useSupabaseClient();
const { updateOrgUser } = useWorkspace();

const props = defineProps<{
  open: boolean;
  userId: string | null;
  users: any[] | null;
  orgId?: string;
}>();

const emit = defineEmits<{
  (e: "update:open", v: boolean): void;
  (e: "saved"): void;
}>();

const form = reactive<{ firstName: string; lastName: string; role: "staff" | "manager"; avatarPath: string; description: string }>({
  firstName: "",
  lastName: "",
  role: "staff",
  avatarPath: "",
  description: "",
});

watchEffect(() => {
  const u = props.open ? props.users?.find((u) => u.auth_user_id === props.userId) : null;
  if (!u) return;
  form.firstName = u.first_name;
  form.lastName = u.last_name;
  form.role = u.role;
  form.avatarPath = u.avatar_path || "";
  form.description = u.description || "";
});

const avatarUrl = computed(() => {
  if (!form.avatarPath) return "";
  return supabase.storage.from("user-avatars").getPublicUrl(form.avatarPath).data.publicUrl;
});

const uploadUserAvatar = async (file: File) => {
  const orgId = props.orgId;
  const uid = props.userId;
  if (!orgId) throw new Error("Missing org id");
  if (!uid) throw new Error("Missing user id");

  const ext = file.name.split(".").pop()?.toLowerCase() || "png";
  const path = `${orgId}/${uid}/avatar.${ext}`;

  const { error } = await supabase.storage.from("user-avatars").upload(path, file, {
    upsert: true,
    contentType: file.type,
  });

  if (error) throw error;

  form.avatarPath = path;
};

const deleteUserAvatar = async () => {
  if (!form.avatarPath) return;

  const { error } = await supabase.storage.from("user-avatars").remove([form.avatarPath]);
  if (error) throw error;

  form.avatarPath = "";
};

const save = async () => {
  if (!props.userId) return;

  await updateOrgUser(props.userId, { ...form });

  emit("update:open", false);
  emit("saved");
};
</script>

<template>
  <UModal :open="open" @update:open="emit('update:open', $event)" title="Kullanıcıyı düzenle" description="Ad, soyad, rol ve avatarını güncelle.">
    <template #body>
      <div class="space-y-2">
        <input v-model="form.firstName" placeholder="Ad" class="w-full border border-black/20 px-3 py-1 outline-none" />
        <input v-model="form.lastName" placeholder="Soyad" class="w-full border border-black/20 px-3 py-1 outline-none" />

        <select v-model="form.role" class="w-full border border-black/20 px-3 py-1 outline-none">
          <option value="staff">staff</option>
          <option value="manager">manager</option>
        </select>

        <div class="flex items-center justify-between gap-2">
          <input
            type="file"
            accept="image/*"
            class="w-full border border-black/20 px-3 py-1 outline-none"
            @change="
              (e) => {
                const f = (e.target as HTMLInputElement).files?.[0];
                if (f) uploadUserAvatar(f);
                (e.target as HTMLInputElement).value = '';
              }
            "
          />
          <button v-if="form.avatarPath" class="px-2 py-1 hover:underline cursor-pointer" @click="deleteUserAvatar">Sil</button>
        </div>

        <img v-if="avatarUrl" :src="avatarUrl" alt="Avatar" class="h-10 w-10 object-cover border border-black/10" />

        <input v-model="form.description" placeholder="Açıklama" class="w-full border border-black/20 px-3 py-1 outline-none" />
      </div>
    </template>

    <template #footer>
      <div class="flex justify-between w-full">
        <button class="px-2 py-1 hover:underline cursor-pointer" @click="emit('update:open', false)">Vazgeç</button>
        <button class="bg-red-600 px-2 py-1 text-white hover:bg-red-500" @click="save">Kaydet</button>
      </div>
    </template>
  </UModal>
</template>
