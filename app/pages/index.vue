<script setup lang="ts">
const { data: me } = await useFetch("/api/me");

const text = ref("");
const assignee = ref("");
const priority = ref("");
const items = ref<any[]>([]);

const create = () => {
  if (!text.value.trim()) return;
  if (!assignee.value) return;
  if (!priority.value) return;
  items.value.unshift({
    text: text.value,
    assignee: assignee.value,
    priority: priority.value,
  });
  text.value = "";
  assignee.value = "";
  priority.value = "";
};
</script>

<template>
  <div class="flex flex-col space-y-3">
    <div>Merhaba {{ me?.first_name }}</div>

    <div class="border border-dotted p-2">
      <textarea v-model="text" placeholder="Talep oluştur" class="w-full resize-none bg-transparent outline-none" @keydown.enter.exact.prevent="create" />

      <div class="flex gap-4">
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

        <button @click="create" class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500 ml-8">Gönder</button>
      </div>
    </div>

    <div class="space-y-2">
      <div v-for="(i, idx) in items" :key="idx">
        <span class="">[{{ i.assignee }} · {{ i.priority }}]</span>
        {{ i.text }}
      </div>
    </div>
  </div>
</template>
