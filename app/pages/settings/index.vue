<script setup lang="ts">
const { data } = useLazyFetch("/api/org/overview", {
  default: () => null,
});

useSeoMeta({
  title: computed(() => (data.value ? data.value.organization.name : "")),
});

const editingOrg = ref(false);
const saveOrg = () => {
  editingOrg.value = false;
};
</script>

<template>
  <section class="">
    <div v-if="!data" class="space-y-2">
      <div class="h-4 w-48 animate-pulse rounded bg-zinc-200" />
      <div class="h-4 w-64 animate-pulse rounded bg-zinc-200" />
      <div class="h-4 w-56 animate-pulse rounded bg-zinc-200" />
      <div class="mt-4 h-8 w-24 animate-pulse rounded bg-zinc-200" />
    </div>

    <div v-else class="p-3">
      <!-- Organization -->
      <div class="mb-4">
        <div class="opacity-60">organization</div>

        <div v-if="!editingOrg">
          {{ data.organization.name }}
          <button class="underline ml-2" @click="editingOrg = true">edit</button>
        </div>

        <div v-else>
          <input v-model="data.organization.name" class="bg-transparent border-b outline-none" />
          <button class="underline ml-2" @click="saveOrg">save</button>
        </div>
      </div>

      <!-- Users -->
      <div class="flex flex-col space-y-2">
        <div class="flex items-center justify-between">
          <div>kullanıcılar ({{ data.users.length }})</div>
        </div>

        <div class="flex flex-col space-y-2 bg-black/5 p-3">
          <NuxtLink to="/settings/users" class="group flex cursor-pointer items-center space-x-2">
            <div class="flex h-4 w-4 items-center justify-center rounded-full bg-black/10 text-black/50" aria-hidden="true"><span class="mt-0.5">+</span></div>
            <div class="group-hover:underline">Kullanıcı ekle</div>
          </NuxtLink>

          <div v-for="user in data.users" :key="user.auth_user_id" class="flex items-center space-x-2">
            <img src="https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png" alt="" class="h-4 w-4 shrink-0 rounded-full" />
            <div>{{ user.first_name }} {{ user.last_name }}</div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
