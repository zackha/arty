<script setup lang="ts">
import type { SelectMenuItem } from "@nuxt/ui";

const props = defineProps<{ modelValue: boolean; assignedTo?: string }>();
const emit = defineEmits<{
  (e: "update:modelValue", v: boolean): void;
}>();
const { create: createTicket, refreshList, uploadAttachments, dropFile } = useTickets();
const { me, users: workspaceUsers } = useWorkspace();
const users = computed(() => workspaceUsers.value);
const dropzone = useTemplateRef<{ onFiles: (e: Event) => void }>("dropzone");

const form = reactive({
  description: "",
  priority: "" as TicketPriority | "",
  assignedTo: "",
});

const files = ref<File[]>([]);
const isSubmitting = ref(false);
const priorityItems = Object.entries(PRIORITY_META).map(([value, meta]) => ({
  label: meta.label,
  value,
  icon: meta.icon,
  ui: { itemLeadingIcon: meta.menuIconClass },
})) satisfies SelectMenuItem[];

const assigneeItems = computed(() =>
  (users.value ?? []).map((u: any) => {
    const isSelf = u.auth_user_id === me.value?.auth_user_id;
    return { label: isSelf ? `${u.first_name} ${u.last_name}`.trim() + " (Ben)" : `${u.first_name} ${u.last_name}`.trim(), value: u.auth_user_id } satisfies SelectMenuItem;
  }),
);

const assigneeUser = computed(() => (users.value ?? []).find((u: any) => u.auth_user_id === form.assignedTo));

const reset = () => {
  Object.assign(form, { description: "", priority: "", assignedTo: props.assignedTo ?? "" });
  files.value = [];
};

watch(
  () => props.modelValue,
  (open) => {
    if (open) form.assignedTo = props.assignedTo ?? "";
  },
);
const canSubmit = computed(() => form.description.trim().length > 0 && form.assignedTo.trim().length > 0 && !!form.priority);

const create = async () => {
  if (!canSubmit.value || isSubmitting.value) return;

  isSubmitting.value = true;

  const payload: NewTicketPayload = {
    description: form.description.trim(),
    priority: form.priority as TicketPriority,
    assignedTo: form.assignedTo.trim(),
  };

  const list = [...files.value];
  emit("update:modelValue", false);

  const notification = push.promise("Talep oluşturuluyor...");

  try {
    const created = await createTicket(payload);
    await refreshList();
    await uploadAttachments(created.id, list);
    reset();
    notification.resolve({ message: created.title, duration: 8000, props: { number: created.number } });
  } catch {
    notification.reject("Talep oluşturulamadı.");
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <UModal
    :open="modelValue"
    title="Yeni Talep Oluştur"
    description="Yeni bir destek talebi oluşturun"
    :ui="{ content: 'overflow-visible' }"
    @update:open="emit('update:modelValue', $event)">
    <template #content>
      <div class="relative flex max-h-screen flex-col overflow-hidden">
        <div class="min-h-0 flex-1 overflow-y-auto">
          <div class="flex w-full flex-col">
            <UiAttachmentList :items="files" modal @remove="files = dropFile(files, $event.index)" />
            <LazyUiEditor v-model="form.description" :autofocus="modelValue" :users="users" placeholder="Açıklama yazın..." :ui="{ base: 'min-h-36 pt-3 p-4 sm:p-4 sm:pt-3' }" />
          </div>
        </div>

        <div class="flex shrink-0 items-center justify-between border-t border-black/5 bg-black/1 p-3">
          <div class="flex items-center gap-3">
            <label class="ring-accented hover:bg-elevated flex size-8 cursor-pointer items-center justify-center rounded-full text-black/60 shadow-sm ring transition ring-inset">
              <UiSystemIcon name="paperclip" weight="medium" class="size-4" />
              <input type="file" multiple class="hidden" @change="dropzone?.onFiles" />
            </label>

            <USelectMenu
              v-model="form.assignedTo"
              value-key="value"
              :items="assigneeItems"
              placeholder="Sorumlu"
              icon="i-solar-user-circle-bold"
              :search-input="{ placeholder: 'Kullanıcı ara...' }"
              :content="{ align: 'start' }">
              <template #leading="{ ui }">
                <UiAvatar
                  v-if="assigneeUser"
                  :path="assigneeUser.avatar_path"
                  :name="`${assigneeUser.first_name} ${assigneeUser.last_name}`.trim()"
                  :class="ui.leadingAvatar()"
                  :size="ui.leadingAvatarSize()" />
              </template>
              <template #item-leading="{ item }">
                <UiAvatar :path="(users ?? []).find((u: any) => u.auth_user_id === item.value)?.avatar_path" :name="item.label" size="2xs" />
              </template>
            </USelectMenu>

            <USelectMenu
              v-model="form.priority"
              icon="i-akar-icons-circle-alert-fill"
              value-key="value"
              :items="priorityItems"
              :search-input="false"
              placeholder="Öncelik"
              :content="{ align: 'start' }">
              <template #leading>
                <UIcon
                  v-if="form.priority"
                  data-slot="leadingIcon"
                  :name="priorityItems.find((item) => item.value === form.priority)?.icon"
                  :class="['size-4 shrink-0', priorityItems.find((item) => item.value === form.priority)?.ui?.itemLeadingIcon]" />
              </template>
            </USelectMenu>
          </div>

          <div class="flex items-center gap-2">
            <UiAiTextEditor v-model="form.description" />
            <button :disabled="!canSubmit || isSubmitting" @click="create" :class="['button px-3.5', canSubmit && !isSubmitting ? 'bg-blue-500' : 'bg-blue-300']">
              Talep oluştur
            </button>
          </div>
        </div>

        <UiAttachmentDropzone ref="dropzone" v-model="files" fixed />
      </div>
    </template>
  </UModal>
</template>
