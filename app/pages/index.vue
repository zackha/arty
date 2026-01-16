<!-- app/pages/index.vue -->
<script setup lang="ts">
const user = useSupabaseUser();

useSeoMeta({
  title: "Raysdesk...",
});

const title = ref("");
const text = ref("");
const assignee = ref("");
const priority = ref("");
const items = ref<any[]>([]);

const create = () => {
  if (!title.value || !text.value || !assignee.value || !priority.value) return;

  items.value.unshift({
    title: title.value,
    text: text.value,
    assignee: assignee.value,
    priority: priority.value,
  });

  title.value = "";
  text.value = "";
  assignee.value = "";
  priority.value = "";
};
</script>

<template>
  <div v-if="!user" class="flex flex-col items-center">
    <p class="mb-3 text-black/50">basit ve sade bir talep yönetim sistemi.</p>
    <div class="flex items-center gap-2">
      <NuxtLink to="/login" class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500"> Giriş Yap </NuxtLink>
      <NuxtLink to="/register" class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500"> Kayıt Ol </NuxtLink>
    </div>
  </div>

  <div v-else class="flex flex-col">
    <div>
      <input v-model="title" placeholder="Başlık" class="p-3 w-full bg-transparent outline-none" />
      <textarea v-model="text" placeholder="Açıklama yazın..." class="p-3 pt-0 w-full resize-none bg-transparent outline-none" />

      <div class="flex flex-col">
        <div class="gap-2 flex justify-end p-3">
          <select v-model="assignee" class="bg-black/10 outline-none">
            <option value="" disabled>Assignee seç</option>
            <option value="Recep Ay">Recep Ay</option>
            <option value="Can Aydın">Can Aydın</option>
            <option value="Mehmet Aydın">Mehmet Aydın</option>
            <option value="Selin Arslan">Selin Arslan</option>
          </select>

          <select v-model="priority" class="bg-black/10 outline-none">
            <option value="" disabled>Priority seç</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
          </select>
        </div>
        <div class="flex justify-between border-t border-dotted border-black/30 p-3 items-center">
          <span class="underline">attach</span> <button @click="create" class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500 ml-8">Gönder</button>
        </div>
      </div>
    </div>

    <div v-if="items.length" class="space-y-3 p-3">
      <div v-for="(i, idx) in items" :key="idx">
        <span class="font-bold">[{{ i.assignee }} · {{ i.priority }}]</span>
        {{ i.title }}
      </div>
    </div>
  </div>
</template>
