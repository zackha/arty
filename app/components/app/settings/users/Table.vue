<script setup lang="ts">
defineProps<{
  users: WorkspaceUser[];
  inactive?: boolean;
  reactivatingUserId?: string;
}>();

defineEmits<{
  (e: "edit", userId: string): void;
  (e: "reactivate", userId: string): void;
}>();
</script>

<template>
  <div class="rounded-2xl border border-black/5 bg-black/5">
    <div class="flex justify-between px-6 pt-2 font-medium text-black/50">
      <div>Kullanıcı</div>
      <div>Takım</div>
    </div>

    <div class="m-2 divide-y divide-black/5 overflow-hidden rounded-xl bg-white shadow">
      <AppSettingsUsersRow
        v-for="user in users"
        :key="user.auth_user_id"
        :user="user"
        :inactive="inactive"
        :reactivating="reactivatingUserId === user.auth_user_id"
        @edit="$emit('edit', $event)"
        @reactivate="$emit('reactivate', $event)" />
      <p v-if="!users.length" class="px-4 py-6 text-center text-sm text-black/40">Kullanıcı bulunamadı.</p>
    </div>
  </div>
</template>
