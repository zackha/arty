<script setup lang="ts">
defineProps<{ data?: { first_name?: string; last_name?: string; organization?: { name?: string } } }>();
</script>

<template>
  <aside class="shrink-0 p-3 flex flex-col justify-between">
    <div class="flex flex-col gap-3">
      <NuxtLink to="/settings" class="px-1 py-0.5 hover:bg-red-600 hover:text-white">
        {{ data?.organization?.name }}
      </NuxtLink>

      <div class="space-y-3">
        <NuxtLink to="/" class="flex items-center gap-2 px-1 py-0.5 hover:bg-red-600 hover:text-white">
          <UIcon name="i-dinkie-icons-pencil" class="size-3" />
          <span class="mt-0.5">Yeni talep</span>
        </NuxtLink>

        <NuxtLink to="/" class="flex items-center gap-2 px-1 py-0.5 hover:bg-red-600 hover:text-white">
          <UIcon name="i-dinkie-icons-speech-balloon-empty" class="size-3" />
          <span class="mt-0.5">Mesajlar</span>
        </NuxtLink>
      </div>
    </div>

    <NuxtLink to="/profile" class="px-1 py-0.5 hover:bg-red-600 hover:text-white">
      {{ [data?.first_name, data?.last_name].filter(Boolean).join(" ") }}
    </NuxtLink>
  </aside>
</template>
