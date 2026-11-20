<script setup lang="ts">
// A message as it is quoted, in its author's colour: at the top of the bubble that answers it and, while an answer is
// being written, over the composer.
const props = defineProps<{ message: ChatMessage }>();

const { me, userMap } = useWorkspace();

const name = computed(() => userName(userMap.value.get(props.message.author_id)));
</script>

<template>
  <div class="flex overflow-hidden rounded-[7.5px] bg-[rgb(194_189_184/0.15)] text-[0.8125rem]/5" :style="{ '--tone': AVATAR_COLORS[avatarHue(name)].text }">
    <span class="w-1 shrink-0 bg-(--tone)" />
    <div class="min-w-0 pt-1.25 pr-3 pb-1.75 pl-2">
      <div class="truncate leading-5.5 font-medium text-(--tone)">{{ message.author_id === me?.auth_user_id ? "Sen" : name }}</div>
      <div class="line-clamp-3 wrap-anywhere text-black/60" :class="message.deleted_at && 'italic'">{{ stripMarkdown(messagePreview(message)) }}</div>
    </div>
  </div>
</template>
