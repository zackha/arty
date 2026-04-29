<script setup lang="ts">
const { organization, users } = useWorkspace();

const profileMode = ref<"create" | "edit" | null>(null);
const profileUserId = ref("");
const activeProfileMode = computed(() => profileMode.value ?? "edit");

const openCreate = () => {
  profileMode.value = "create";
  profileUserId.value = "";
};

const openEdit = (userId: string) => {
  profileMode.value = "edit";
  profileUserId.value = userId;
};

const closeProfile = () => {
  profileMode.value = null;
  profileUserId.value = "";
};
</script>

<template>
  <Transition name="page" mode="out-in">
    <AppSettingsProfileForm v-if="profileMode" :mode="activeProfileMode" :org-id="organization?.id" :user-id="profileUserId" :users="users" @back="closeProfile" />

    <section v-else class="space-y-6">
      <header class="flex items-start justify-between">
        <div class="flex items-center gap-2">
          <p class="text-base font-medium">Kullanıcılar</p>
          <div class="rounded-md border border-black/5 bg-black/5 px-1.5 font-medium">{{ users.length }}</div>
        </div>

        <button type="button" class="button gap-2.5 bg-blue-500 px-3.5" @click="openCreate">
          <UiSystemIcon name="plus" weight="medium" class="size-3.5 text-white" />
          Yeni Kullanıcı
        </button>
      </header>

      <AppSettingsUsersTable @edit="openEdit" />
    </section>
  </Transition>
</template>
