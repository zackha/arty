<script setup lang="ts">
const props = defineProps<{
  data?: {
    first_name?: string;
    last_name?: string;
    avatar_path?: string | null;
    description?: string | null;
  };
}>();

defineEmits<{
  (e: "open-profile"): void;
}>();

const { signOut } = useAuth();

const fullName = computed(() => [props.data?.first_name, props.data?.last_name].filter(Boolean).join(" "));
</script>

<template>
  <UPopover :content="{ side: 'top', align: 'start' }" :ui="{ content: 'rounded-xl ring-0 shadow-lg border border-black/15 bg-white' }">
    <UTooltip :delay-duration="0" :content="{ side: 'right' }" :ui="{ content: 'font-medium bg-black text-white ring-black' }" text="Profil">
      <button type="button" class="flex w-full cursor-pointer items-center gap-2 rounded-xl p-2 transition hover:bg-zinc-800/10">
        <UiAvatar :path="data?.avatar_path" :name="fullName" size="xs" />
      </button>
    </UTooltip>

    <template #content="{ close }">
      <div class="p-1">
        <button
          type="button"
          class="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition hover:bg-zinc-800/10"
          @click="
            $emit('open-profile');
            close();
          ">
          <UiAvatar :path="data?.avatar_path" :name="fullName" size="md" />
          <div class="min-w-0">
            <p class="truncate font-medium">{{ fullName }}</p>
            <p v-if="data?.description" class="truncate text-black/50">{{ data.description }}</p>
          </div>
        </button>
      </div>

      <div class="border-t border-black/15" />

      <div class="p-1">
        <button
          type="button"
          class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-red-600 transition hover:bg-red-500/10"
          @click="
            signOut();
            close();
          ">
          <UIcon name="i-akar-icons-sign-out" class="size-4" />
          <span>Çıkış yap</span>
        </button>
      </div>
    </template>
  </UPopover>
</template>
