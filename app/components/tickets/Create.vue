<script setup lang="ts">
import type { SelectMenuItem } from "@nuxt/ui";

const props = defineProps<{ modelValue: boolean; assignedTo?: string }>();
const emit = defineEmits<{
  (e: "update:modelValue", v: boolean): void;
}>();
const { list: tickets, create: createTicket, uploadAttachments, mergeFiles, dropFile } = useTickets();
const { me, users: workspaceUsers } = useWorkspace();
const { useAttachmentDropzone } = useFileStorage();
const users = computed(() => workspaceUsers.value);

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
    const fullName = `${u.first_name} ${u.last_name}`.trim();
    return {
      label: isSelf ? `${fullName} (Ben)` : fullName,
      value: u.auth_user_id,
    } satisfies SelectMenuItem;
  }),
);

const assigneeUser = computed(() => (users.value ?? []).find((u: any) => u.auth_user_id === form.assignedTo));

const onFiles = (event: Event) => {
  const input = event.target as HTMLInputElement;
  files.value = mergeFiles(files.value, Array.from(input.files ?? []));
  input.value = "";
};

const { dragCounter, onDragEnter, onDragLeave, onDragOver, onDrop } = useAttachmentDropzone(files);

const reset = () => {
  Object.assign(form, { description: "", priority: "", assignedTo: props.assignedTo ?? "" });
  files.value = [];
};

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      form.assignedTo = props.assignedTo ?? "";
      document.addEventListener("dragenter", onDragEnter, true);
      document.addEventListener("dragleave", onDragLeave, true);
      document.addEventListener("dragover", onDragOver, true);
      document.addEventListener("drop", onDrop, true);
    } else {
      document.removeEventListener("dragenter", onDragEnter, true);
      document.removeEventListener("dragleave", onDragLeave, true);
      document.removeEventListener("dragover", onDragOver, true);
      document.removeEventListener("drop", onDrop, true);
      dragCounter.value = 0;
    }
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
  const tempId = `creating-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const assigned = users.value.find((u: any) => u.auth_user_id === payload.assignedTo) ?? null;
  const ticketBase = {
    description: payload.description,
    priority: payload.priority,
    status: "open",
    created_at: now,
    created_by: me.value?.auth_user_id ?? me.value?.id ?? null,
    assigned_to: payload.assignedTo,
    created_by_user: me.value ?? null,
    assigned_to_user: assigned,
    comment_count: 0,
    attachment_count: list.length,
  };

  tickets.value = [
    {
      ...ticketBase,
      id: tempId,
      __creating: true,
      title: "Talep oluşturuluyor...",
      updated_at: now,
    },
    ...tickets.value.filter((t) => t.id !== tempId),
  ];

  emit("update:modelValue", false);

  try {
    const created = await createTicket(payload);

    tickets.value = [
      {
        ...ticketBase,
        id: created.id,
        title: created.title,
        number: created.number,
        updated_at: now,
      },
      ...tickets.value.filter((t) => t.id !== tempId && t.id !== created.id),
    ];

    const uploaded = await uploadAttachments(created.id, list);
    tickets.value = tickets.value.map((t) => (t.id === created.id ? { ...t, attachment_count: uploaded.length } : t));
    reset();
  } catch {
    tickets.value = tickets.value.filter((t) => t.id !== tempId);
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <UModal :open="modelValue" title="Yeni Talep Oluştur" description="Yeni bir destek talebi oluşturun" @update:open="emit('update:modelValue', $event)">
    <template #content>
      <div class="relative flex max-h-screen flex-col overflow-hidden">
        <div class="min-h-0 flex-1 overflow-y-auto p-3">
          <div class="flex w-full flex-col gap-3">
            <UiAttachmentList :items="files" @remove="files = dropFile(files, $event.index)" />
            <LazyUiEditor v-model="form.description" :autofocus="modelValue" placeholder="Açıklama yazın..." :ui="{ base: 'min-h-36 px-1 sm:px-1' }" />
          </div>
        </div>

        <div class="flex shrink-0 items-center justify-between border-t border-black/5 bg-black/1 p-3">
          <div class="flex items-center gap-3">
            <label class="ring-accented hover:bg-elevated flex size-8 cursor-pointer items-center justify-center rounded-full text-black/60 shadow-sm ring transition ring-inset">
              <UiSystemIcon name="paperclip" weight="medium" class="size-4" />
              <input type="file" multiple class="hidden" @change="onFiles" />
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

          <button :disabled="!canSubmit || isSubmitting" @click="create" :class="['button px-3.5', canSubmit && !isSubmitting ? 'bg-blue-500' : 'bg-blue-300']">
            Talep oluştur
          </button>
        </div>

        <!-- Drag-drop overlay -->
        <Teleport to="body">
          <Transition name="fade">
            <div v-if="dragCounter > 0" class="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-white/60 backdrop-blur-xs">
              <div class="relative z-10 flex size-20 items-center justify-center rounded-full bg-white shadow-xl">
                <UIcon name="i-akar-icons-cloud-upload" class="size-10 text-black/50" />
              </div>
              <p class="relative z-10 text-xl font-semibold text-black/80">Dosyaları buraya bırak</p>
              <p class="relative z-10 text-sm text-black/50">Maksimum dosya boyutu 1MB</p>
            </div>
          </Transition>
        </Teleport>
      </div>
    </template>
  </UModal>
</template>
