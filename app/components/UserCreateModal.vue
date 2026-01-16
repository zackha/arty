<!-- app/components/UserCreateModal.vue -->
<script setup lang="ts">
const supabase = useSupabaseClient();

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{
  (e: "update:open", v: boolean): void;
  (e: "created"): void;
}>();

const form = reactive({ firstName: "", lastName: "", email: "", avatarPath: "", description: "", role: "staff" });
const reset = () => Object.assign(form, { firstName: "", lastName: "", email: "", avatarPath: "", description: "", role: "staff" });

const canSubmit = computed(() => form.firstName && form.lastName && form.email);

const create = async () => {
  await $fetch("/api/org/users", { method: "POST", body: { ...form } });

  await supabase.auth.signInWithOtp({
    email: form.email,
    options: { emailRedirectTo: `${location.origin}/confirm` },
  });

  reset();
  emit("update:open", false);
  emit("created");
};
</script>

<template>
  <UModal :open="open" @update:open="emit('update:open', $event)" title="Kullanıcı ekle" description="Ad, soyad ve e-posta ile kullanıcı oluştur.">
    <template #body>
      <div class="space-y-2">
        <input v-model="form.firstName" placeholder="Ad" class="w-full border border-black/20 px-3 py-1 outline-none" />
        <input v-model="form.lastName" placeholder="Soyad" class="w-full border border-black/20 px-3 py-1 outline-none" />
        <input v-model="form.email" type="email" placeholder="Email" class="w-full border border-black/20 px-3 py-1 outline-none" />
        <input v-model="form.avatarPath" placeholder="Avatar URL'si" class="w-full border border-black/20 px-3 py-1 outline-none" />
        <input v-model="form.description" placeholder="Açıklama" class="w-full border border-black/20 px-3 py-1 outline-none" />
        <select v-model="form.role" class="w-full border border-black/20 px-3 py-1 outline-none">
          <option value="staff">staff</option>
          <option value="manager">manager</option>
        </select>
      </div>
    </template>

    <template #footer>
      <div class="flex justify-between w-full">
        <button class="px-2 py-1 hover:underline cursor-pointer" @click="emit('update:open', false)">Vazgeç</button>
        <button class="bg-red-600 px-2 py-1 text-white hover:bg-red-500 disabled:opacity-50" :disabled="!canSubmit" @click="create">Kullanıcı Ekle</button>
      </div>
    </template>
  </UModal>
</template>
