<script setup lang="ts">
// A person in the new chat panels, measured on WhatsApp's contact rows: the name, the title under it when there is one.
defineProps<{ user: WorkspaceUser; name: string }>();
</script>

<template>
  <button type="button" class="mx-2.5 flex h-18 w-[calc(100%-1.25rem)] shrink-0 cursor-pointer items-center rounded-xl text-left hover:bg-desert-storm-50">
    <!-- WhatsApp's contact avatars are 49px, a pixel above the middle -->
    <UiAvatar :user="user" size="3xl" class="ms-3.25 me-3.75 -mt-px size-12.25 shrink-0" />
    <span class="min-w-0 flex-1 pe-3.75">
      <span class="block truncate text-base/6 font-[420] text-neutral-950">{{ name }}</span>
      <span v-if="user.description" class="mt-0.5 block truncate text-sm/5 font-[420] tracking-[0.16px] text-black/60">{{ user.description }}</span>
    </span>
  </button>
</template>
