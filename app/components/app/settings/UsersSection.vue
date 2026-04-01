<script setup lang="ts">
const { organization, users } = useWorkspace();

const profileOpen = ref(false);
const profileMode = ref<"create" | "edit">("edit");
const profileUserId = ref<string | null>(null);

const openCreate = () => {
  profileMode.value = "create";
  profileUserId.value = null;
  profileOpen.value = true;
};

const openEdit = (userId: string) => {
  profileMode.value = "edit";
  profileUserId.value = userId;
  profileOpen.value = true;
};
</script>

<template>
  <section class="space-y-6">
    <header class="flex items-start justify-between">
      <div class="flex items-center gap-2">
        <p class="text-base font-medium">Kullanıcılar</p>
        <div class="rounded-md border border-black/5 bg-black/5 px-1.5 font-medium">{{ users.length }}</div>
      </div>

      <div
        @click="openCreate"
        class="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-black px-3 py-2 text-xs font-semibold text-white transition hover:bg-black/70">
        <UiSystemIcon name="plus" weight="medium" class="size-3 text-white/60" />
        Kullanıcı ekle
      </div>
    </header>

    <AppSettingsUsersTable @edit="openEdit" />

    <AppProfileDialog v-model="profileOpen" :mode="profileMode" :user-id="profileUserId" :users="users" :org-id="organization?.id" />
  </section>
</template>
