<!-- app/components/OrgUpdateModal.vue -->
<script setup lang="ts">
const supabase = useSupabaseClient();
const { updateOrganization } = useWorkspaceState();

const props = defineProps<{
  open: boolean;
  organization?: { id?: string; name?: string; logo_path?: string | null };
}>();

const emit = defineEmits<{
  (e: "update:open", v: boolean): void;
  (e: "saved"): void;
}>();

const form = reactive({ name: "", logoPath: "" });

watchEffect(() => {
  if (!props.open) return;
  form.name = props.organization?.name || "";
  form.logoPath = props.organization?.logo_path || "";
});

const logoUrl = computed(() => {
  if (!form.logoPath) return "";
  return supabase.storage.from("org-logos").getPublicUrl(form.logoPath).data.publicUrl;
});

const uploadLogo = async (file: File) => {
  const orgId = props.organization?.id;
  if (!orgId) throw new Error("Missing organization id");

  const ext = file.name.split(".").pop()?.toLowerCase() || "png";
  const path = `${orgId}/logo.${ext}`;

  const { error } = await supabase.storage.from("org-logos").upload(path, file, {
    upsert: true,
    contentType: file.type,
  });

  if (error) throw error;

  form.logoPath = path;
};

const deleteLogo = async () => {
  if (!form.logoPath) return;

  const { error } = await supabase.storage.from("org-logos").remove([form.logoPath]);
  if (error) throw error;

  form.logoPath = "";
};

const save = async () => {
  await updateOrganization({ ...form });
  emit("update:open", false);
  emit("saved");
};
</script>

<template>
  <UModal :open="open" @update:open="emit('update:open', $event)" title="Organizasyonu güncelle" description="Organizasyon adını ve logosunu güncelle.">
    <template #body>
      <div class="space-y-2">
        <input v-model="form.name" placeholder="Organizasyon adı" class="w-full border border-black/20 px-3 py-1 outline-none" />

        <div class="flex items-center justify-between gap-2">
          <input
            type="file"
            accept="image/*"
            class="w-full border border-black/20 px-3 py-1 outline-none"
            @change="
              (e) => {
                const f = (e.target as HTMLInputElement).files?.[0];
                if (f) uploadLogo(f);
                (e.target as HTMLInputElement).value = '';
              }
            "
          />
          <button v-if="form.logoPath" class="px-2 py-1 hover:underline cursor-pointer" @click="deleteLogo">Sil</button>
        </div>

        <img v-if="logoUrl" :src="logoUrl" alt="Logo" class="h-10 w-10 object-cover border border-black/10" />
      </div>
    </template>

    <template #footer>
      <div class="flex justify-between w-full">
        <button class="px-2 py-1 hover:underline cursor-pointer" @click="emit('update:open', false)">Vazgeç</button>
        <button class="bg-red-600 px-2 py-1 text-white hover:bg-red-500 cursor-pointer" @click="save">Kaydet</button>
      </div>
    </template>
  </UModal>
</template>
