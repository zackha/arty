<script setup lang="ts">
defineEmits<{
  (e: "delete"): void;
}>();
</script>

<template>
  <article class="bg-desert-storm-50 rounded-xl border border-black/10 p-4">
    <div class="space-y-1">
      <p class="font-medium">Hesabı Sil</p>
      <p class="text-black/45">Organizasyonu, kullanıcıları, talepleri, mesajları ve ilişkili dosyaları kalıcı olarak siler.</p>
    </div>

    <button type="button" class="button mt-3 bg-red-600 px-3.5" @click="$emit('delete')">Hesabı Sil</button>
  </article>
</template>
