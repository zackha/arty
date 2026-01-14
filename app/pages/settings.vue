<script setup lang="ts">
const { data, refresh } = useLazyFetch("/api/org/overview", {
  default: () => null,
});

useSeoMeta({
  title: computed(() => (data.value ? data.value.organization.name : "")),
});

const orgUpdateOpen = ref(false);
const userCreateOpen = ref(false);

const userEditOpen = ref(false);
const userEditId = ref<string | null>(null);

const openUser = (id: string) => {
  userEditId.value = id;
  userEditOpen.value = true;
};
</script>

<template>
  <section class="flex items-center justify-center">
    <div v-if="!data" class="space-y-2 p-3">
      <div class="h-4 w-48 animate-pulse rounded bg-zinc-200" />
      <div class="h-4 w-64 animate-pulse rounded bg-zinc-200" />
      <div class="h-4 w-56 animate-pulse rounded bg-zinc-200" />
      <div class="mt-4 h-8 w-24 animate-pulse rounded bg-zinc-200" />
    </div>

    <div v-else class="p-3 space-y-5">
      <!-- Organization -->
      <div class="flex flex-col justify-center items-center space-y-2 relative">
        <img :src="data.organization.logo_path" alt="" class="h-12 w-12 rounded-full" />
        <div class="flex items-center space-x-3">
          <span>{{ data.organization.name }}</span>
        </div>
        <button class="absolute top-1 right-7 cursor-pointer" @click="orgUpdateOpen = true"><UIcon name="i-dinkie-icons-pencil" /></button>
        <OrgUpdateModal v-model:open="orgUpdateOpen" :organization="data.organization" @saved="refresh()" />
      </div>

      <!-- Users -->
      <div class="flex flex-col space-y-2">
        <div class="flex items-center justify-between">
          <div>{{ data.users.length }} kullanıcı</div>
        </div>

        <div class="flex flex-col bg-black/5 p-2 rounded-xl">
          <button @click="userCreateOpen = true" class="flex cursor-pointer items-center p-3 rounded-lg hover:bg-black/5 space-x-2">
            <div class="flex size-7 text-2xl items-center justify-center rounded-full bg-[#e1e1e1] text-[#a3a3a3]" aria-hidden="true"><span class="mt-0.5">+</span></div>
            <div class="">Kullanıcı ekle</div>
          </button>
          <UserCreateModal v-model:open="userCreateOpen" @created="refresh()" />

          <button
            v-for="user in data.users"
            :key="user.auth_user_id"
            type="button"
            class="flex space-x-7 p-3 rounded-lg hover:bg-black/5 justify-between w-full text-left cursor-pointer"
            @click="openUser(user.auth_user_id)"
          >
            <div class="flex space-x-2">
              <img src="https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png" alt="" class="size-7 shrink-0 rounded-full" />
              <div class="flex flex-col">
                <span>{{ user.first_name }} {{ user.last_name }}</span>
                <span class="text-[9px] text-black/60">{{ user.email }}</span>
              </div>
            </div>

            <span v-if="user.role === 'manager'" class="text-[9px] text-black/60">admin</span>
          </button>
          <UserUpdateModal v-model:open="userEditOpen" :user-id="userEditId" :users="data?.users" @saved="refresh()" />
        </div>
      </div>
    </div>
  </section>
</template>
