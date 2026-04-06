<script setup lang="ts">
const appVersion = useRuntimeConfig().public.version;

defineEmits<{
  (e: "open-release-notes"): void;
}>();

const helpLinks = [
  {
    href: "mailto:zckhtln@icloud.com?subject=Skarp%20İletişim",
    title: "İletişim",
    description: "Destek ve genel sorular için bize yaz.",
  },
  {
    href: "mailto:zckhtln@icloud.com?subject=Skarp%20Geri%20Bildirim&body=Geri%20bildiriminizi%20buraya%20yazabilirsiniz.",
    title: "Geri bildirim",
    description: "Öneri ve düşüncelerinizi bizimle paylaş.",
  },
] as const;
</script>

<template>
  <section class="space-y-4">
    <header class="flex flex-col items-center">
      <p class="font-semibold">Skarp</p>
      <p class="text-black/40">v{{ appVersion }}</p>
      <img src="/ios-icon.png" alt="Skarp" class="size-60 rounded-xl object-cover p-6" />
    </header>

    <nav class="mt-4 flex flex-col gap-3">
      <a v-for="item in helpLinks" :key="item.title" :href="item.href" class="bg-desert-storm-50 flex flex-col gap-1 rounded-md border border-black/5 p-3 hover:bg-black/5">
        <span class="font-semibold text-black/60">{{ item.title }}</span>
        <span class="text-black/40">{{ item.description }}</span>
      </a>

      <button
        type="button"
        class="bg-desert-storm-50 flex cursor-pointer flex-col gap-1 rounded-md border border-black/5 p-3 text-left hover:bg-black/5"
        @click="$emit('open-release-notes')">
        <span class="font-semibold text-black/60">Sürüm notları</span>
        <span class="text-black/40">Skarp'ın en son güncellemelerinin sürüm notları</span>
      </button>
    </nav>

    <p class="mx-3 text-black/50">© {{ new Date().getFullYear() }} Skarp LLC</p>
  </section>
</template>
