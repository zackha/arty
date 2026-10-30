<script setup lang="ts">
const { organization, users, activeUsers, reactivateUser } = useWorkspace();
const { confirm } = useConfirm();

const profileMode = ref<"create" | "edit" | null>(null);
const profileUserId = ref("");
const view = ref<"active" | "inactive">("active");
const reactivatingUserId = ref("");
const activeProfileMode = computed(() => profileMode.value ?? "edit");
const inactiveUsers = computed(() => users.value.filter((user) => user.deactivated_at));
const displayedUsers = computed(() => (view.value === "active" ? activeUsers.value : inactiveUsers.value));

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

const selectView = (next: "active" | "inactive") => {
  view.value = next;
};

const restoreUser = async (userId: string) => {
  if (reactivatingUserId.value) return;
  if (!(await confirm({ title: "Bu kullanıcı yeniden aktifleştirilsin mi?", description: "Rolü ve takımları eskisi gibi geri gelir.", confirmText: "Aktifleştir" }))) return;
  reactivatingUserId.value = userId;
  try {
    await reactivateUser(userId);
    push.success("Kullanıcı yeniden aktifleştirildi.");
  } catch (error: any) {
    push.error(error?.data?.statusMessage || error?.data?.message || error?.message || "Kullanıcı aktifleştirilemedi.");
  } finally {
    reactivatingUserId.value = "";
  }
};
</script>

<template>
  <Transition name="page" mode="out-in">
    <AppSettingsProfileForm v-if="profileMode" :mode="activeProfileMode" :org-id="organization?.id" :user-id="profileUserId" :users="activeUsers" @back="closeProfile" />

    <section v-else class="space-y-6">
      <header class="flex items-start justify-between">
        <div class="flex items-center gap-2">
          <p class="text-base font-medium">Kullanıcılar</p>
          <div class="rounded-md border border-black/5 bg-black/5 px-1.5 font-medium">{{ displayedUsers.length }}</div>
        </div>

        <button type="button" class="button gap-2.5 bg-blue-500 px-3.5" @click="openCreate">
          <UiSystemIcon name="plus" weight="medium" class="size-3.5 text-white" />
          Yeni Kullanıcı
        </button>
      </header>

      <div class="flex gap-1 rounded-xl bg-black/5 p-1 text-sm font-medium">
        <button type="button" class="flex-1 rounded-lg px-3 py-2 transition" :class="view === 'active' ? 'bg-white shadow-sm' : 'text-black/45'" @click="selectView('active')">
          Aktif üyeler
        </button>
        <button type="button" class="flex-1 rounded-lg px-3 py-2 transition" :class="view === 'inactive' ? 'bg-white shadow-sm' : 'text-black/45'" @click="selectView('inactive')">
          Pasif üyeler
        </button>
      </div>

      <AppSettingsUsersTable :users="displayedUsers" :inactive="view === 'inactive'" :reactivating-user-id="reactivatingUserId" @edit="openEdit" @reactivate="restoreUser" />
    </section>
  </Transition>
</template>
