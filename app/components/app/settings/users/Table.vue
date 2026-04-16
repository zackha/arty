<script setup lang="ts">
import AppSettingsUserRow from "./Row.vue";

const { users } = useWorkspace();

defineEmits<{
  (e: "edit", userId: string): void;
}>();
</script>

<template>
  <div class="rounded-2xl border border-black/5 bg-black/5">
    <div class="flex justify-between px-6 pt-2 font-medium text-black/50">
      <div>Kullanıcı</div>
      <div>Takım</div>
    </div>

    <div class="m-2 divide-y divide-black/5 overflow-hidden rounded-xl bg-white shadow">
      <AppSettingsUserRow v-for="user in users" :key="user.auth_user_id" :user="user" @edit="$emit('edit', $event)" />
    </div>
  </div>
</template>
