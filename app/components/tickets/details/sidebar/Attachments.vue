<script setup lang="ts">
const props = defineProps<{
  ticket?: any;
}>();

const { userMap } = useWorkspace();

// In timeline order, without the ones still uploading.
const items = computed<Attachment[]>(() =>
  [
    ...(props.ticket?.attachments ?? []),
    ...(props.ticket?.comments ?? []).flatMap((comment: any) => props.ticket.comment_attachments?.[comment.data?.commentId ?? comment.id] ?? []),
  ].filter((item) => item.path),
);
const images = computed(() => items.value.filter(isImageAttachment));
const viewing = ref<number | null>(null);

const open = (item: Attachment) => {
  if (isImageAttachment(item)) viewing.value = images.value.indexOf(item);
  else openAttachmentFile(item);
};
</script>

<template>
  <section v-if="items.length" class="flex flex-col gap-1 @max-3xl:hidden">
    <h3 class="px-1 text-xs font-medium text-black/40">
      Ekler <span class="text-[0.625rem]">· {{ items.length }}</span>
    </h3>
    <div class="flex max-h-[40vh] flex-col overflow-y-auto">
      <div v-for="item in items" :key="item.id" class="group flex items-center gap-1 rounded-lg p-1 hover:bg-black/5">
        <button type="button" class="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left" @click="open(item)">
          <img v-if="isImageAttachment(item)" :src="item.url ?? undefined" alt="" loading="lazy" class="size-7 shrink-0 rounded-md border border-black/10 object-cover" />
          <UiAttachmentIcon v-else :name="item.name" class="size-7" />
          <span class="min-w-0">
            <span class="block truncate text-[0.6875rem] font-medium text-black/80">{{ item.name }}</span>
            <span class="block truncate text-[0.625rem] text-black/40">{{
              [userMap.get(item.uploader_id ?? "")?.first_name, formatFileSize(item.size)].filter(Boolean).join(" · ")
            }}</span>
          </span>
        </button>

        <button
          type="button"
          :aria-label="`${item.name} indir`"
          class="flex size-6.5 shrink-0 cursor-pointer items-center justify-center rounded-md text-black/60 opacity-0 group-hover:opacity-100 hover:bg-black/5 hover:text-black focus-visible:opacity-100"
          @click="downloadAttachment(item)">
          <UiSystemIcon name="arrow.down.to.line" weight="medium" class="size-3.5" />
        </button>
      </div>
    </div>

    <UiAttachmentViewer v-model="viewing" :items="images" />
  </section>
</template>
