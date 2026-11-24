<script setup lang="ts">
// The organization's people, as macOS 27's Users & Groups lists them: one row each with its info button, a sheet to
// change them or invite someone (Kullanıcı ekle…), and those taken out below, ready to come back. Admins come first,
// everyone else in the order they already have.
const { users, activeUsers, reactivateUser } = useWorkspace();
const { confirm } = useConfirm();

const sheetOpen = ref(false);
const sheetUserId = ref<string | null>(null);
const reactivatingUserId = ref("");

const listed = computed(() => [...activeUsers.value].sort((a, b) => Number(b.role === "manager") - Number(a.role === "manager")));
const inactiveUsers = computed(() => users.value.filter((user) => user.deactivated_at));

const openSheet = (userId: string | null) => {
  sheetUserId.value = userId;
  sheetOpen.value = true;
};

const restoreUser = async (userId: string) => {
  if (reactivatingUserId.value) return;
  if (!(await confirm({ title: "Bu kullanıcı yeniden aktifleştirilsin mi?", description: "Rolü ve takımları eskisi gibi geri gelir.", confirmText: "Aktifleştir" }))) return;
  reactivatingUserId.value = userId;
  try {
    await reactivateUser(userId);
    push.success("Kullanıcı yeniden aktifleştirildi.");
  } catch (error) {
    pushError(error, "Kullanıcı aktifleştirilemedi.");
  } finally {
    reactivatingUserId.value = "";
  }
};
</script>

<template>
  <AppSettingsSharedPane>
    <AppSettingsSharedGroup>
      <AppSettingsSharedRow
        v-for="user in listed"
        :key="user.auth_user_id"
        as="button"
        size="tall"
        :label="personName(user)"
        :description="user.description || user.email"
        @click="openSheet(user.auth_user_id)">
        <template #icon>
          <UiAvatar :user="user" size="md" />
        </template>
        <span v-if="user.role === 'manager'" class="text-black/50">Admin</span>
        <UiSystemIcon name="info.circle" weight="medium" class="size-4.25 shrink-0 text-black/50" />
      </AppSettingsSharedRow>
    </AppSettingsSharedGroup>

    <AppSettingsSharedActions>
      <button type="button" class="push-button" @click="openSheet(null)">Kullanıcı ekle…</button>
    </AppSettingsSharedActions>

    <AppSettingsSharedGroup v-if="inactiveUsers.length" title="Pasif kullanıcılar" description="Giriş yapamazlar. İstediğin zaman yeniden aktifleştirebilirsin.">
      <AppSettingsSharedRow v-for="user in inactiveUsers" :key="user.auth_user_id" size="tall" :label="personName(user)" :description="user.email">
        <template #icon>
          <UiAvatar :user="user" size="md" />
        </template>
        <button type="button" class="push-button" :disabled="reactivatingUserId === user.auth_user_id" @click="restoreUser(user.auth_user_id)">Aktifleştir…</button>
      </AppSettingsSharedRow>
    </AppSettingsSharedGroup>

    <AppSettingsUsersSheet v-model:open="sheetOpen" :user-id="sheetUserId" />
  </AppSettingsSharedPane>
</template>
