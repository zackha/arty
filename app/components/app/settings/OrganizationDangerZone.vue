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

    <button
      type="button"
      class="mt-3 cursor-pointer rounded-full border border-black/15 bg-red-600 px-4 py-1 text-white hover:bg-red-700"
      @click="$emit('delete')">
      Hesabımı Sil
    </button>
  </article>
</template>
