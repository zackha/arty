<script setup lang="ts">
// "Yeni sohbet" as WhatsApp has it: panels that slide in over the thread list. A person opens their chat; "Yeni grup"
// goes on to picking members, then to the group's icon and optional name. Esc and the back arrow go one step back.
const open = defineModel<boolean>({ required: true });

const emit = defineEmits<{ open: [id: string] }>();

const { otherUsers, usersById, userName, startChat } = useMessages();
const { confirm } = useConfirm();

const stage = ref<"members" | "group" | null>(null);
const query = ref("");
const memberQuery = ref("");
const selectedIds = ref<string[]>([]);
const title = ref("");
const iconFile = ref<File | null>(null);
const iconPreview = ref("");

const search = useTemplateRef("search");
const memberInput = useTemplateRef("memberInput");
const titleInput = useTemplateRef("titleInput");

const people = computed(() => [...otherUsers.value].sort((a, b) => userName(a).localeCompare(userName(b), "tr")));
const matching = (q: string) => {
  const needle = q.trim().toLocaleLowerCase("tr-TR");
  return needle ? people.value.filter((u) => `${userName(u)} ${u.description ?? ""}`.toLocaleLowerCase("tr-TR").includes(needle)) : people.value;
};
const found = computed(() => matching(query.value));
const addable = computed(() => matching(memberQuery.value).filter((u) => !selectedIds.value.includes(u.auth_user_id)));
const selected = computed(() => selectedIds.value.flatMap((id) => usersById.value.get(id) ?? []));

const setIcon = (file: File | null) => {
  if (iconPreview.value) URL.revokeObjectURL(iconPreview.value);
  iconFile.value = file;
  iconPreview.value = file ? URL.createObjectURL(file) : "";
};

// Each step's first field takes the focus; preventScroll keeps the sliding panel from scrolling the list under it
const focusStep = () =>
  nextTick(() => {
    const field = stage.value === "group" ? titleInput.value : stage.value === "members" ? memberInput.value : search.value;
    field?.focus({ preventScroll: true });
  });

watch(open, (isOpen) => {
  if (!isOpen) return;
  stage.value = null;
  query.value = "";
});

watch([open, stage], ([isOpen]) => {
  if (isOpen) focusStep();
});

// A step sliding away can take the focus with it: a dialog asked from it gives the focus back to its trigger while the
// panel is still leaving. Once it is gone, the step on top takes the focus again.
const refocus = () => {
  if (open.value) focusStep();
};

const startGroup = () => {
  selectedIds.value = [];
  memberQuery.value = "";
  title.value = "";
  setIcon(null);
  stage.value = "members";
};

const addMember = (id: string) => {
  selectedIds.value = [...selectedIds.value, id];
  memberQuery.value = "";
  focusStep();
};

const removeMember = (id: string) => {
  selectedIds.value = selectedIds.value.filter((x) => x !== id);
  focusStep();
};

const back = async () => {
  if (stage.value === "group") stage.value = "members";
  else if (stage.value === "members") {
    if (selectedIds.value.length && !(await confirm({ title: "Grup taslağı silinsin mi?", confirmText: "Sil", tone: "danger" }))) return;
    stage.value = null;
  } else open.value = false;
};

const openChat = (...args: Parameters<typeof startChat>) => {
  open.value = false;
  emit("open", startChat(...args));
};

const createGroup = () => openChat(selectedIds.value, title.value.trim(), iconFile.value);

onBeforeUnmount(() => setIcon(null));
</script>

<template>
  <!-- .prevent marks the Escape as handled: the confirm dialog it may open listens on the window and would take the same
       keystroke as its own dismissal -->
  <div class="contents" @keydown.esc.prevent="back">
    <Transition name="drawer">
      <MessagesCreatePanel v-if="open" title="Yeni sohbet" @back="back">
        <div class="shrink-0 px-5 pt-0.5 pb-1.5">
          <UiSearchInput ref="search" v-model="query" placeholder="Ad veya unvan ara" />
        </div>

        <UiScrollFade color="white" class="min-h-0 flex-1">
          <!-- The gaps above and below the rows are the content's, not the area's: sticky edges stop at the area's padding -->
          <div class="py-2.5">
            <button
              v-if="!query.trim()"
              type="button"
              class="mx-2.5 mb-2.25 flex h-16 w-[calc(100%-1.25rem)] shrink-0 cursor-pointer items-center rounded-xl text-left hover:bg-desert-storm-50"
              @click="startGroup">
              <span class="ms-3.25 me-4 flex size-12 shrink-0 items-center justify-center rounded-full bg-blue-500 text-white">
                <UiSystemIcon name="person.2.badge.plus.fill" weight="medium" class="size-8.75 -translate-[0.5px]" />
              </span>
              <span class="text-base/6 font-[420] text-neutral-950">Yeni grup</span>
            </button>

            <MessagesCreatePerson v-for="user in found" :key="user.auth_user_id" :user="user" :name="userName(user)" @click="openChat([user.auth_user_id])" />
            <p v-if="!found.length" class="px-5 py-6 text-center text-sm text-black/60">Kişi bulunamadı</p>
          </div>
        </UiScrollFade>
      </MessagesCreatePanel>
    </Transition>

    <Transition name="drawer" @after-leave="refocus">
      <MessagesCreatePanel v-if="open && stage" title="Grup üyeleri ekle" @back="back">
        <!-- WhatsApp's box runs 4px past its padding, to 448px: the right padding is 30px, not 34 -->
        <div class="shrink-0 ps-8.5 pe-7.25 pt-6.5 pb-3">
          <div class="border-b border-black/10 px-0.5 pt-1.5">
            <ul v-if="selected.length" class="flex flex-wrap gap-x-1.5 pb-1.5" aria-label="Seçilen kişiler">
              <li v-for="user in selected" :key="user.auth_user_id" class="flex h-8.5 items-center">
                <UiAvatar :user="user" size="xs" class="me-2 -mt-px size-6.5" />
                <span class="text-base/6 font-[420] text-neutral-950">{{ userName(user) }}</span>
                <button
                  type="button"
                  class="ms-1.75 me-1.25 flex size-6 cursor-pointer items-center justify-center text-black/60"
                  :aria-label="`${userName(user)} kişisini çıkar`"
                  @click="removeMember(user.auth_user_id)">
                  <UiSystemIcon name="xmark" weight="semibold" class="size-4" />
                </button>
              </li>
            </ul>
            <input
              ref="memberInput"
              v-model="memberQuery"
              class="block w-full py-0.5 text-[0.9375rem]/[1.375rem] outline-none placeholder:text-black/55"
              :placeholder="selected.length ? '' : 'Ad veya unvan ara'"
              aria-label="Ad veya unvan ara" />
          </div>
        </div>

        <UiScrollFade color="white" class="-mt-px min-h-0 flex-1">
          <!-- The same gap below the rows as the new chat list, until the "İleri" bar under them brings its own -->
          <div :class="{ 'pb-2.5': !selected.length }">
            <MessagesCreatePerson v-for="user in addable" :key="user.auth_user_id" :user="user" :name="userName(user)" @click="addMember(user.auth_user_id)" />
            <p v-if="!addable.length && memberQuery.trim()" class="px-5 py-6 text-center text-sm text-black/60">Kişi bulunamadı</p>
          </div>
        </UiScrollFade>

        <div v-if="selected.length" class="shrink-0 px-6 pt-4 pb-6">
          <button type="button" class="button h-10 w-full bg-blue-500" @click="stage = 'group'">İleri</button>
        </div>
      </MessagesCreatePanel>
    </Transition>

    <Transition name="drawer" @after-leave="refocus">
      <MessagesCreatePanel v-if="open && stage === 'group'" title="Yeni grup" @back="back">
        <UiImageUploadField
          overlay
          :preview-url="iconPreview"
          preview-alt="Grup ikonu"
          select-label="Grup ikonu ekle"
          remove-label="İkonu kaldır"
          class="mx-auto my-7 shrink-0"
          @select="setIcon"
          @remove="setIcon(null)">
          <template #preview>
            <UiAvatar :src="iconPreview || DEFAULT_GROUP_ICON" name="Grup" size="3xl" class="size-32" />
          </template>
        </UiImageUploadField>

        <!-- WhatsApp keeps room for a label above the field and a counter under it -->
        <div class="mx-8 mt-6 mb-11.75 shrink-0 border-b-2 border-black/10 transition-colors focus-within:border-blue-500">
          <input
            ref="titleInput"
            v-model="title"
            class="block w-full pt-2 pb-1.25 text-[1.0625rem]/[1.5625rem] outline-none placeholder:text-base placeholder:text-black/50"
            placeholder="Grup adı (isteğe bağlı)"
            aria-label="Grup adı"
            @keydown.enter="createGroup" />
        </div>

        <button type="button" class="button mx-auto size-11.5 shrink-0 bg-blue-500" aria-label="Grubu oluştur" @click="createGroup">
          <UiSystemIcon name="checkmark" weight="bold" class="size-4" />
        </button>
      </MessagesCreatePanel>
    </Transition>
  </div>
</template>
