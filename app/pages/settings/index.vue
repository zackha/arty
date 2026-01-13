<script setup lang="ts">
const { data } = useLazyFetch("/api/org/overview", {
  default: () => null,
});

useSeoMeta({
  title: computed(() => (data.value ? data.value.organization.name : "")),
});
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
      <div class="flex flex-col justify-center items-center space-y-2">
        <img src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRNtNUGfe7Jedmv4LHQz-QtZ2_-LlAk-Iuj8Q&s" alt="" class="h-12 w-12 rounded-full" />
        <span>{{ data.organization.name }}</span>
      </div>

      <!-- Users -->
      <div class="flex flex-col space-y-2">
        <div class="flex items-center justify-between">
          <div>{{ data.users.length }} kullanıcı</div>
        </div>

        <div class="flex flex-col space-y-2 bg-black/5 p-3 rounded-lg">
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
