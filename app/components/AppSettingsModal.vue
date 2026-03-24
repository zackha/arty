<!-- app/components/AppSettingsModal.vue -->
<script setup lang="ts">
import MarkdownIt from "markdown-it";
import { toast } from "vue-sonner";

const supabase = useSupabaseClient();
const appVersion = useRuntimeConfig().public.version;

const props = defineProps<{
  modelValue: boolean;
}>();

const emit = defineEmits<{
  (e: "update:modelValue", value: boolean): void;
}>();

const { signOut } = useAuth();

const {
  me,
  organization,
  users,
  teams,
  updateOrganization,
  deleteOrganization,
  createTeam,
  updateTeam,
  deleteTeam,
  addTeamMember,
  addTeamSupervisor,
  removeTeamMember,
  removeTeamSupervisor,
} = useWorkspace();
const data = computed(() => (organization.value ? { organization: organization.value, users: users.value, teams: teams.value } : null));
const canManageTeams = computed(() => me.value?.role === "manager");

const profileOpen = ref(false);
const profileMode = ref<"create" | "edit">("edit");
const profileUserId = ref<string | null>(null);
const teamOpen = ref(false);
const teamMode = ref<"create" | "edit">("create");
const teamId = ref("");
const deleteOrgConfirmOpen = ref(false);
const releaseNotesOpen = ref(false);
const activeSection = ref<"organization" | "users" | "teams" | "help">("organization");

const teamForm = reactive({ name: "" });
const teamSaving = ref(false);
const teamDeletingId = ref("");
const memberSavingKey = ref("");
const supervisorSavingKey = ref("");
const teamSelections = reactive<Record<string, string>>({});
const supervisorSelections = reactive<Record<string, string>>({});
const createSupervisorId = ref("");
const createSupervisorIds = ref<string[]>([]);
const createMemberId = ref("");
const createMemberIds = ref<string[]>([]);

const orgSaving = ref(false);
const orgDeleting = ref(false);
const orgSaveQueued = ref(false);
let orgNameDebounceTimer: ReturnType<typeof setTimeout> | null = null;
const orgFileInput = ref<HTMLInputElement | null>(null);
const orgSelectedFile = ref<File | null>(null);
const orgPreviewUrl = ref("");
const orgRemoveLogo = ref(false);
const orgForm = reactive({ name: "", logoPath: "" });
const initialOrgLogoPath = ref("");

const MAX_SIZE = 5 * 1024 * 1024;
const VALID_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const markdown = new MarkdownIt({ breaks: true, linkify: true });
const showError = (error: any) => toast.error(error?.data?.statusMessage || error?.data?.message || error?.statusMessage || error?.message || "Bir hata oluştu.");

const resetOrgTransient = () => {
  orgSelectedFile.value = null;
  if (orgPreviewUrl.value) URL.revokeObjectURL(orgPreviewUrl.value);
  orgPreviewUrl.value = "";
  orgRemoveLogo.value = false;
};

const syncOrgForm = () => {
  const org = data.value?.organization;
  if (!org) return;
  activeSection.value = "organization";
  orgForm.name = org.name ?? "";
  orgForm.logoPath = org.logo_path ?? "";
  initialOrgLogoPath.value = orgForm.logoPath;
  resetOrgTransient();
};

watch(
  [() => props.modelValue, () => organization.value?.id],
  ([isOpen, orgId], [wasOpen, previousOrgId]) => {
    if (!isOpen || (wasOpen && orgId === previousOrgId)) return;
    syncOrgForm();
  },
  { immediate: true },
);

const queueOrganizationSave = () => {
  if (!props.modelValue || !data.value?.organization) return;
  if (orgNameDebounceTimer) clearTimeout(orgNameDebounceTimer);

  orgNameDebounceTimer = setTimeout(() => {
    const org = data.value?.organization;
    const name = orgForm.name.trim();
    if (!props.modelValue || !org || !name || name === (org.name ?? "")) return;
    void saveOrganizationInfo();
  }, 450);
};

const openUserCreate = () => {
  profileMode.value = "create";
  profileUserId.value = null;
  profileOpen.value = true;
};
const openUserEdit = (id: string) => {
  profileMode.value = "edit";
  profileUserId.value = id;
  profileOpen.value = true;
};
const currentTeam = computed(() => teams.value.find((team) => team.id === teamId.value) ?? null);
const openTeamCreate = () => {
  teamMode.value = "create";
  teamId.value = "";
  teamForm.name = "";
  createSupervisorId.value = "";
  createSupervisorIds.value = [];
  createMemberId.value = "";
  createMemberIds.value = [];
  teamOpen.value = true;
};
const openTeamEdit = (team: WorkspaceTeam) => {
  teamMode.value = "edit";
  teamId.value = team.id;
  teamForm.name = team.name;
  teamSelections[team.id] ||= "";
  supervisorSelections[team.id] ||= "";
  createSupervisorId.value = "";
  createSupervisorIds.value = [];
  createMemberId.value = "";
  createMemberIds.value = [];
  teamOpen.value = true;
};
const closeTeamModal = () => {
  teamOpen.value = false;
  teamMode.value = "create";
  teamId.value = "";
  teamForm.name = "";
  createSupervisorId.value = "";
  createSupervisorIds.value = [];
  createMemberId.value = "";
  createMemberIds.value = [];
};

const orgLogoUrl = computed(
  () => orgPreviewUrl.value || (!orgRemoveLogo.value && orgForm.logoPath ? supabase.storage.from("org-logos").getPublicUrl(orgForm.logoPath).data.publicUrl : ""),
);

const chooseOrgLogo = () => orgFileInput.value?.click();

const onOrgFileChange = (e: Event) => {
  const target = e.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;
  if (!VALID_TYPES.includes(file.type) || file.size > MAX_SIZE) return;

  orgSelectedFile.value = file;
  orgRemoveLogo.value = false;
  orgPreviewUrl.value && URL.revokeObjectURL(orgPreviewUrl.value);
  orgPreviewUrl.value = URL.createObjectURL(file);
  target.value = "";

  void saveOrganizationInfo();
};

const markOrgLogoForRemoval = () => {
  orgSelectedFile.value = null;
  orgPreviewUrl.value = "";
  orgRemoveLogo.value = true;
  void saveOrganizationInfo();
};

const saveOrganizationInfo = async () => {
  const org = data.value?.organization;
  const nextName = orgForm.name.trim();
  if (!org?.id || !nextName) return;

  if (orgSaving.value) {
    orgSaveQueued.value = true;
    return;
  }

  orgSaving.value = true;
  const previousName = org.name ?? "";
  const previousLogoPath = org.logo_path ?? "";

  try {
    const oldLogoPath = initialOrgLogoPath.value;
    let newLogoPath = orgForm.logoPath;

    if (orgSelectedFile.value) {
      const ext = orgSelectedFile.value.name.split(".").pop()?.toLowerCase() || "png";
      newLogoPath = `${org.id}/logo-${Date.now()}.${ext}`;

      await supabase.storage.from("org-logos").upload(newLogoPath, orgSelectedFile.value, {
        upsert: true,
        contentType: orgSelectedFile.value.type,
      });
    }

    if (orgRemoveLogo.value) newLogoPath = "";

    if (organization.value) {
      organization.value = {
        ...organization.value,
        name: nextName,
        logo_path: newLogoPath || null,
      };
    }

    await updateOrganization({
      name: nextName,
      logoPath: newLogoPath,
    });

    if (oldLogoPath && oldLogoPath !== newLogoPath) {
      await supabase.storage.from("org-logos").remove([oldLogoPath]);
    }

    initialOrgLogoPath.value = newLogoPath;
    orgForm.logoPath = newLogoPath;
    resetOrgTransient();
  } catch (error: any) {
    if (organization.value) {
      organization.value = {
        ...organization.value,
        name: previousName,
        logo_path: previousLogoPath || null,
      };
    }
    showError(error);
  } finally {
    orgSaving.value = false;

    if (orgSaveQueued.value) {
      orgSaveQueued.value = false;
      void saveOrganizationInfo();
    }
  }
};

const deleteOrganizationAccount = async () => {
  if (orgDeleting.value) return;

  orgDeleting.value = true;

  try {
    await deleteOrganization();
    await signOut();
    deleteOrgConfirmOpen.value = false;
    emit("update:modelValue", false);
    await navigateTo("/login");
  } catch (error: any) {
    showError(error);
  } finally {
    orgDeleting.value = false;
  }
};

onBeforeUnmount(() => orgNameDebounceTimer && clearTimeout(orgNameDebounceTimer));

const availableUsersForTeam = (teamId: string) => {
  const team = teams.value.find((entry) => entry.id === teamId);
  const memberIds = new Set((team?.members ?? []).map((member) => member.auth_user_id));
  return users.value.filter((user) => !memberIds.has(user.auth_user_id));
};

const availableSupervisorsForCreate = computed(() => {
  const ids = new Set(createSupervisorIds.value);
  return users.value.filter((user) => !ids.has(user.auth_user_id));
});

const createSupervisors = computed(() => {
  const ids = new Set(createSupervisorIds.value);
  return users.value.filter((user) => ids.has(user.auth_user_id));
});

const availableMembersForCreate = computed(() => {
  const ids = new Set(createMemberIds.value);
  return users.value.filter((user) => !ids.has(user.auth_user_id));
});

const createMembers = computed(() => {
  const ids = new Set(createMemberIds.value);
  return users.value.filter((user) => ids.has(user.auth_user_id));
});

const availableSupervisorsForTeam = (teamId: string) => {
  const team = teams.value.find((entry) => entry.id === teamId);
  const supervisorIds = new Set((team?.supervisors ?? []).map((user) => user.auth_user_id));
  return users.value.filter((user) => !supervisorIds.has(user.auth_user_id));
};

const addCreateSupervisor = () => {
  if (!createSupervisorId.value || createSupervisorIds.value.includes(createSupervisorId.value)) return;
  createSupervisorIds.value.push(createSupervisorId.value);
  createSupervisorId.value = "";
};

const removeCreateSupervisor = (userId: string) => {
  createSupervisorIds.value = createSupervisorIds.value.filter((id) => id !== userId);
};

const addCreateMember = () => {
  if (!createMemberId.value || createMemberIds.value.includes(createMemberId.value)) return;
  createMemberIds.value.push(createMemberId.value);
  createMemberId.value = "";
};

const removeCreateMember = (userId: string) => {
  createMemberIds.value = createMemberIds.value.filter((id) => id !== userId);
};

const submitTeam = () => {
  const name = teamForm.name.trim();
  if (!name) return;

  teamSaving.value = true;

  (teamMode.value === "create" ? createTeam({ name, supervisorIds: createSupervisorIds.value, memberIds: createMemberIds.value }) : updateTeam(teamId.value, { name }))
    .then(closeTeamModal)
    .catch(showError)
    .finally(() => {
      teamSaving.value = false;
    });
};

const requestDeleteCurrentTeam = (teamId: string) => {
  if (confirm("Takımı silmek istiyor musun?")) void deleteCurrentTeam(teamId);
};

const deleteCurrentTeam = (teamIdValue: string) => {
  teamDeletingId.value = teamIdValue;

  deleteTeam(teamIdValue)
    .then(() => {
      delete teamSelections[teamIdValue];
      if (teamIdValue === teamId.value) closeTeamModal();
    })
    .catch(showError)
    .finally(() => {
      teamDeletingId.value = "";
    });
};

const submitTeamMember = (teamId: string) => {
  const userId = teamSelections[teamId];
  if (!userId) return;

  memberSavingKey.value = `${teamId}:${userId}`;

  addTeamMember(teamId, { userId })
    .then(() => {
      teamSelections[teamId] = "";
    })
    .catch(showError)
    .finally(() => {
      memberSavingKey.value = "";
    });
};

const deleteTeamMember = (teamId: string, userId: string) => {
  memberSavingKey.value = `${teamId}:${userId}`;

  removeTeamMember(teamId, userId)
    .catch(showError)
    .finally(() => {
      memberSavingKey.value = "";
    });
};

const submitTeamSupervisor = (teamId: string) => {
  const userId = supervisorSelections[teamId];
  if (!userId) return;

  supervisorSavingKey.value = `${teamId}:${userId}`;

  addTeamSupervisor(teamId, { userId })
    .then(() => {
      supervisorSelections[teamId] = "";
    })
    .catch(showError)
    .finally(() => {
      supervisorSavingKey.value = "";
    });
};

const deleteTeamSupervisor = (teamId: string, userId: string) => {
  supervisorSavingKey.value = `${teamId}:${userId}`;

  removeTeamSupervisor(teamId, userId)
    .catch(showError)
    .finally(() => {
      supervisorSavingKey.value = "";
    });
};

const userTeams = (userId: string) => teams.value.filter((team) => team.members.some((member) => member.auth_user_id === userId));

const settingsSections = [
  { key: "users", label: "Kullanıcılar", icon: "i-akar-icons-person" },
  { key: "teams", label: "Takımlar", icon: "i-akar-icons-people-group" },
  { key: "help", label: "Yardım", icon: "i-akar-icons-question" },
] as const;

const proFeatures = [
  "Ücretsiz plandaki tüm özellikler",
  "Sınırsız talep oluştur",
  "Ekibinle mesajlaş, grup mesajları oluştur",
  "Sınırsız dosya ekleri",
  "Öncelikli destek",
  "Yeni özelliklere erken erişim",
];

const helpLinks = [
  {
    href: "mailto:zckhtln@icloud.com?subject=Raysdesk%20İletişim",
    title: "İletişim",
    description: "Destek ve genel sorular için bize yaz.",
  },
  {
    href: "mailto:zckhtln@icloud.com?subject=Raysdesk%20Geri%20Bildirim&body=Geri%20bildiriminizi%20buraya%20yazabilirsiniz.",
    title: "Geri bildirim",
    description: "Öneri ve düşüncelerinizi bizimle paylaş.",
  },
] as const;

const { data: releases, pending: releasesPending, refresh: refreshReleases } = useFetch<GitHubRelease[]>("/api/releases");

const openReleaseNotes = () => {
  releaseNotesOpen.value = true;
  void refreshReleases();
};
const renderReleaseBody = (body?: string | null) => markdown.render(body || "");
</script>

<template>
  <UModal
    :open="modelValue"
    @update:open="emit('update:modelValue', $event)"
    :ui="{ content: 'rounded-3xl  overflow-hidden max-h-[85vh] max-md:min-h-[60vh] md:h-150 md:max-w-170', overlay: 'backdrop-blur-sm bg-elevated/10' }"
  >
    <template #content>
      <div v-if="data" class="flex h-168 overflow-y-auto">
        <aside class="flex h-full flex-col border-r border-black/5 bg-desert-storm-50 p-3">
          <button
            type="button"
            class="mb-3 inline-flex size-9 items-center justify-center rounded-xl transition hover:bg-black/5"
            aria-label="Ayarları kapat"
            @click="emit('update:modelValue', false)"
          >
            <UIcon name="i-akar-icons-cross" class="size-4" />
          </button>

          <button
            type="button"
            class="flex items-center gap-3 rounded-xl px-3 py-3 text-left transition"
            :class="activeSection === 'organization' ? 'bg-black/5' : 'hover:bg-black/5'"
            @click="activeSection = 'organization'"
          >
            <UAvatar :src="orgLogoUrl" :alt="orgForm.name || data.organization.name" size="lg" class="shrink-0" />
            <div class="min-w-0">
              <p class="truncate font-semibold">{{ orgForm.name || data.organization.name }}</p>
              <p class="text-[11px] text-black/35">Free</p>
            </div>
          </button>

          <button
            v-for="section in settingsSections"
            :key="section.key"
            type="button"
            class="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition"
            :class="activeSection === section.key ? 'bg-black/5' : 'hover:bg-black/5'"
            @click="activeSection = section.key"
          >
            <UIcon :name="section.icon" class="size-3 shrink-0" />
            <span class="mt-0.5">{{ section.label }}</span>
          </button>
        </aside>

        <main class="flex-1 overflow-y-auto p-6">
          <section v-if="activeSection === 'organization'" class="space-y-4">
            <header class="flex items-center justify-between">
              <p class="font-semibold">Hesap Bilgileri</p>
              <AppSpinner v-if="orgSaving" class="size-4 text-black/40" />
            </header>

            <div class="flex flex-col items-center gap-4 pt-2">
              <div class="group relative mb-2">
                <UAvatar :src="orgLogoUrl" :alt="orgForm.name || data.organization.name" size="3xl" class="size-30 shadow-xl" />
                <input ref="orgFileInput" type="file" accept="image/jpeg,image/png,image/webp,image/gif" class="hidden" @change="onOrgFileChange" />
                <div class="absolute right-0 bottom-0">
                  <UPopover :content="{ side: 'bottom', align: 'start' }" :ui="{ content: 'rounded-xl ring-0 shadow-lg border border-black/10 bg-white p-1' }">
                    <button type="button" class="inline-flex cursor-pointer rounded-full bg-white p-1.5 shadow-md">
                      <UIcon name="i-akar-icons-pencil" class="size-3.5" />
                    </button>

                    <template #content="{ close }">
                      <div class="flex min-w-40 flex-col">
                        <button
                          type="button"
                          class="flex items-center gap-2 rounded-lg px-2.5 py-2 transition hover:bg-black/5"
                          @click="
                            chooseOrgLogo();
                            close();
                          "
                        >
                          <UIcon name="i-akar-icons-camera" class="size-3" />
                          <span>Logo seç</span>
                        </button>
                        <button
                          v-if="orgLogoUrl"
                          type="button"
                          class="flex items-center gap-2 rounded-lg px-2.5 py-2 text-red-600 transition hover:bg-red-50"
                          @click="
                            markOrgLogoForRemoval();
                            close();
                          "
                        >
                          <UIcon name="i-akar-icons-trash-can" class="size-3" />
                          <span>Logoyu kaldır</span>
                        </button>
                      </div>
                    </template>
                  </UPopover>
                </div>
              </div>

              <label class="flex w-full flex-col gap-1 rounded-lg border border-black/15 p-2.5">
                <span class="text-black/40">Organizasyon adı</span>
                <input v-model="orgForm.name" placeholder="Organizasyon adı" class="w-full outline-none" @input="queueOrganizationSave" />
              </label>

              <section class="w-full space-y-4">
                <article class="rounded-xl border border-black/10 bg-desert-storm-50 px-4 py-3">
                  <div class="flex items-center justify-between gap-4">
                    <div class="flex flex-col gap-1">
                      <p class="font-semibold">Raysdesk Free</p>
                      <p class="text-black/45">5 kullanıcıya kadar ücretsiz</p>
                    </div>
                    <p class="text-right">
                      <span class="block text-black/50">Kullanıcı</span>
                      <span class="block text-lg">{{ data.users.length }}</span>
                    </p>
                  </div>
                </article>

                <article class="rounded-xl border border-black/10 bg-desert-storm-50 p-4">
                  <header class="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                    <div class="space-y-1">
                      <p class="font-semibold">Raysdesk PRO planına geç</p>
                      <p class="text-black/45">$12 kullanıcı/ay</p>
                    </div>

                    <button type="button" class="premium-button cursor-pointer rounded-full px-4 py-2 font-semibold text-white">
                      <p class="mt-0.5">Şimdi yükselt</p>
                    </button>
                  </header>

                  <div class="my-4 h-px bg-black/10" />

                  <ul class="space-y-2 text-black/80">
                    <li v-for="feature in proFeatures" :key="feature" class="flex items-center gap-2">
                      <UIcon name="i-akar-icons-check-box-fill" class="size-4 shrink-0 text-blue-500" />
                      <span class="mt-0.5">{{ feature }}</span>
                    </li>
                  </ul>
                </article>

                <article class="rounded-xl border border-red-200 bg-red-50/40 p-4">
                  <div class="flex items-center justify-between gap-3">
                    <div class="space-y-1">
                      <p class="font-semibold text-red-700">Hesabı Sil</p>
                      <p class="text-red-600/80">Organizasyonu, kullanıcıları, talepleri, mesajları ve ilişkili dosyaları kalıcı olarak siler.</p>
                    </div>
                    <button
                      type="button"
                      class="rounded-lg border border-red-200 px-3 py-2 text-red-700 disabled:opacity-50"
                      :disabled="orgDeleting"
                      @click="deleteOrgConfirmOpen = true"
                    >
                      Sil
                    </button>
                  </div>
                </article>
              </section>
            </div>
          </section>

          <section v-else-if="activeSection === 'users'" class="space-y-3">
            <header>
              <p class="font-semibold">{{ data.users.length }} kullanıcı</p>
            </header>

            <div class="flex flex-col rounded-xl bg-black/5 p-2">
              <button @click="openUserCreate" class="flex cursor-pointer items-center gap-2 rounded-lg p-3 hover:bg-black/5">
                <div class="flex size-7 items-center justify-center rounded-full bg-[#e1e1e1] text-2xl text-[#a3a3a3]" aria-hidden="true"><span class="mt-0.5">+</span></div>
                <div>Kullanıcı ekle</div>
              </button>

              <button
                v-for="user in data.users"
                :key="user.auth_user_id"
                type="button"
                class="flex w-full cursor-pointer justify-between rounded-lg p-3 text-left hover:bg-black/5"
                @click="openUserEdit(user.auth_user_id)"
              >
                <div class="flex gap-2">
                  <AppAvatar :path="user.avatar_path" :name="[user.first_name, user.last_name].filter(Boolean).join(' ')" size="sm" />

                  <div class="flex flex-col gap-1">
                    <span>{{ user.first_name }} {{ user.last_name }}</span>
                    <span class="text-[9px] text-black/60">{{ user.description }}</span>

                    <div v-if="userTeams(user.auth_user_id).length" class="flex flex-wrap gap-1.5">
                      <span
                        v-for="team in userTeams(user.auth_user_id)"
                        :key="team.id"
                        class="inline-flex items-center rounded-full bg-white px-2 py-0.5 text-[10px] text-black/55 ring-1 ring-black/8"
                      >
                        {{ team.name }}
                      </span>
                    </div>
                  </div>
                </div>

                <span v-if="user.role === 'manager'" class="text-[9px] text-black/60">admin</span>
              </button>
            </div>
          </section>

          <section v-else-if="activeSection === 'teams'" class="space-y-3">
            <header>
              <p class="font-semibold">{{ data.teams.length }} takım</p>
            </header>

            <div class="flex flex-col rounded-xl bg-black/5 p-2">
              <button v-if="canManageTeams" type="button" class="flex cursor-pointer items-center gap-2 rounded-lg p-3 hover:bg-black/5" @click="openTeamCreate">
                <div class="flex size-7 items-center justify-center rounded-full bg-[#e1e1e1] text-2xl text-[#a3a3a3]" aria-hidden="true"><span class="mt-0.5">+</span></div>
                <div>Takım oluştur</div>
              </button>

              <button
                v-for="team in data.teams"
                :key="team.id"
                type="button"
                class="flex w-full cursor-pointer justify-between rounded-lg p-3 text-left hover:bg-black/5"
                @click="openTeamEdit(team)"
              >
                <div class="space-y-1">
                  <p>{{ team.name }}</p>
                  <p class="text-[9px] text-black/60">{{ team.members.length }} üye</p>

                  <div v-if="team.supervisors.length" class="flex flex-wrap gap-1.5">
                    <span
                      v-for="supervisor in team.supervisors"
                      :key="supervisor.auth_user_id"
                      class="inline-flex items-center rounded-full bg-desert-storm-50 px-2 py-0.5 text-[10px] text-black/55 ring-1 ring-black/8"
                    >
                      Sorumlu: {{ supervisor.first_name }} {{ supervisor.last_name }}
                    </span>
                  </div>

                  <div v-if="team.members.length" class="flex flex-wrap gap-1.5">
                    <span
                      v-for="member in team.members"
                      :key="member.auth_user_id"
                      class="inline-flex items-center rounded-full bg-white px-2 py-0.5 text-[10px] text-black/55 ring-1 ring-black/8"
                    >
                      {{ member.first_name }} {{ member.last_name }}
                    </span>
                  </div>
                </div>

                <UIcon name="i-akar-icons-chevron-right" class="mt-1 size-3 shrink-0 text-black/35" />
              </button>

              <p v-if="!data.teams.length" class="rounded-xl border border-dashed border-black/10 px-3 py-4 text-black/45">Henüz takım yok.</p>
            </div>
          </section>

          <section v-else class="space-y-4">
            <header class="flex flex-col items-center">
              <p class="font-semibold">Raysdesk</p>
              <p class="text-black/40">v{{ appVersion }}</p>
              <img src="/eye.png" alt="Raysdesk" class="size-66 rounded-xl object-cover" />
            </header>

            <nav class="mt-4 flex flex-col gap-3">
              <a v-for="item in helpLinks" :key="item.title" :href="item.href" class="flex flex-col gap-1 rounded-md border border-black/5 bg-desert-storm-50 p-3 hover:bg-black/5">
                <span class="font-semibold text-black/60">{{ item.title }}</span>
                <span class="text-black/40">{{ item.description }}</span>
              </a>

              <button type="button" class="flex flex-col gap-1 rounded-md border border-black/5 bg-desert-storm-50 p-3 text-left hover:bg-black/5" @click="openReleaseNotes">
                <span class="font-semibold text-black/60">Sürüm notları</span>
                <span class="text-black/40">Raysdesk'in en son güncellemelerinin sürüm notları</span>
              </button>
            </nav>

            <p class="mx-3 text-black/50">© {{ new Date().getFullYear() }} Raysdesk LLC</p>
          </section>

          <AppProfileModal v-model="profileOpen" :mode="profileMode" :user-id="profileUserId" :users="data?.users" :org-id="data?.organization?.id" />
        </main>
      </div>
    </template>
  </UModal>

  <UModal v-model:open="teamOpen" :ui="{ content: 'rounded-3xl overflow-hidden max-w-xl', overlay: 'backdrop-blur-sm bg-elevated/10' }">
    <template #content>
      <section class="max-h-[75vh] space-y-5 overflow-y-auto p-5">
        <header class="flex items-center justify-between gap-3 border-b border-black/10 pb-3">
          <div>
            <p class="font-semibold">{{ teamMode === "create" ? "Takım oluştur" : "Takımı düzenle" }}</p>
            <p class="text-black/45">{{ teamMode === "create" ? "Yeni takım adını gir." : "Takım adını ve üyelerini buradan yönet." }}</p>
          </div>
          <button
            type="button"
            class="inline-flex size-9 items-center justify-center rounded-xl transition hover:bg-black/5"
            aria-label="Takım modalını kapat"
            @click="closeTeamModal"
          >
            <UIcon name="i-akar-icons-cross" class="size-4" />
          </button>
        </header>

        <div class="space-y-4">
          <label class="flex flex-col gap-1 rounded-lg border border-black/15 p-2.5">
            <span class="text-black/40">Takım adı</span>
            <input v-model="teamForm.name" placeholder="Takım adı" class="w-full outline-none" @keydown.enter.prevent="submitTeam" />
          </label>

          <div v-if="teamMode === 'create'" class="space-y-3 rounded-lg border border-black/10 p-3">
            <div>
              <p class="font-semibold">Takım sorumluları</p>
              <p class="text-black/45">Takıma atanan kişilerin taleplerini daha sonra görebilecek kişiler. İstersen boş bırakabilirsin; takım üyesi olmaları gerekmez.</p>
            </div>

            <div v-if="createSupervisors.length" class="flex flex-wrap gap-2">
              <div v-for="supervisor in createSupervisors" :key="supervisor.auth_user_id" class="inline-flex items-center gap-2 rounded-full bg-black/5 px-2.5 py-1">
                <AppAvatar :path="supervisor.avatar_path" :name="[supervisor.first_name, supervisor.last_name].filter(Boolean).join(' ')" size="xs" />
                <span class="text-xs">{{ supervisor.first_name }} {{ supervisor.last_name }}</span>
                <button type="button" class="text-black/40 transition hover:text-red-600" @click="removeCreateSupervisor(supervisor.auth_user_id)">
                  <UIcon name="i-akar-icons-cross" class="size-3" />
                </button>
              </div>
            </div>

            <div class="flex items-center gap-2">
              <select v-model="createSupervisorId" class="min-w-0 flex-1 rounded-lg border border-black/10 bg-white px-3 py-2 outline-none">
                <option value="">Sorumlu seç</option>
                <option v-for="user in availableSupervisorsForCreate" :key="user.auth_user_id" :value="user.auth_user_id">{{ user.first_name }} {{ user.last_name }}</option>
              </select>

              <button type="button" class="rounded-lg border border-black/10 px-3 py-2 disabled:opacity-50" :disabled="!createSupervisorId" @click="addCreateSupervisor">
                Ekle
              </button>
            </div>
          </div>

          <div v-if="teamMode === 'create'" class="space-y-3 rounded-lg border border-black/10 p-3">
            <div>
              <p class="font-semibold">Takım üyeleri</p>
              <p class="text-black/45">Takımı oluştururken başlangıç üyelerini ekleyebilirsin.</p>
            </div>

            <div v-if="createMembers.length" class="flex flex-wrap gap-2">
              <div v-for="member in createMembers" :key="member.auth_user_id" class="inline-flex items-center gap-2 rounded-full bg-black/5 px-2.5 py-1">
                <AppAvatar :path="member.avatar_path" :name="[member.first_name, member.last_name].filter(Boolean).join(' ')" size="xs" />
                <span class="text-xs">{{ member.first_name }} {{ member.last_name }}</span>
                <button type="button" class="text-black/40 transition hover:text-red-600" @click="removeCreateMember(member.auth_user_id)">
                  <UIcon name="i-akar-icons-cross" class="size-3" />
                </button>
              </div>
            </div>

            <div class="flex items-center gap-2">
              <select v-model="createMemberId" class="min-w-0 flex-1 rounded-lg border border-black/10 bg-white px-3 py-2 outline-none">
                <option value="">Üye seç</option>
                <option v-for="user in availableMembersForCreate" :key="user.auth_user_id" :value="user.auth_user_id">{{ user.first_name }} {{ user.last_name }}</option>
              </select>

              <button type="button" class="rounded-lg border border-black/10 px-3 py-2 disabled:opacity-50" :disabled="!createMemberId" @click="addCreateMember">Ekle</button>
            </div>
          </div>

          <div class="flex justify-end">
            <button type="button" class="rounded-lg bg-black px-3 py-2 text-white disabled:opacity-50" :disabled="teamSaving || !teamForm.name.trim()" @click="submitTeam">
              {{ teamSaving ? "Kaydediliyor" : teamMode === "create" ? "Oluştur" : "Kaydet" }}
            </button>
          </div>

          <template v-if="teamMode === 'edit' && currentTeam">
            <div class="space-y-3 border-t border-black/10 pt-4">
              <p class="font-semibold">Takım sorumluları</p>

              <div v-if="currentTeam.supervisors.length" class="flex flex-wrap gap-2">
                <div v-for="supervisor in currentTeam.supervisors" :key="supervisor.auth_user_id" class="inline-flex items-center gap-2 rounded-full bg-black/5 px-2.5 py-1">
                  <AppAvatar :path="supervisor.avatar_path" :name="[supervisor.first_name, supervisor.last_name].filter(Boolean).join(' ')" size="xs" />
                  <span class="text-xs">{{ supervisor.first_name }} {{ supervisor.last_name }}</span>
                  <button
                    v-if="canManageTeams"
                    type="button"
                    class="text-black/40 transition hover:text-red-600 disabled:opacity-50"
                    :disabled="supervisorSavingKey === `${currentTeam.id}:${supervisor.auth_user_id}`"
                    @click="deleteTeamSupervisor(currentTeam.id, supervisor.auth_user_id)"
                  >
                    <UIcon name="i-akar-icons-cross" class="size-3" />
                  </button>
                </div>
              </div>
              <div v-if="canManageTeams && availableSupervisorsForTeam(currentTeam.id).length" class="flex items-center gap-2">
                <select v-model="supervisorSelections[currentTeam.id]" class="min-w-0 flex-1 rounded-lg border border-black/10 bg-white px-3 py-2 outline-none">
                  <option value="">Sorumlu seç</option>
                  <option v-for="user in availableSupervisorsForTeam(currentTeam.id)" :key="user.auth_user_id" :value="user.auth_user_id">
                    {{ user.first_name }} {{ user.last_name }}
                  </option>
                </select>

                <button
                  type="button"
                  class="rounded-lg border border-black/10 px-3 py-2 disabled:opacity-50"
                  :disabled="!supervisorSelections[currentTeam.id] || supervisorSavingKey === `${currentTeam.id}:${supervisorSelections[currentTeam.id]}`"
                  @click="submitTeamSupervisor(currentTeam.id)"
                >
                  Ekle
                </button>
              </div>

              <div class="border-t border-black/10 pt-4"></div>

              <p class="font-semibold">Üyeler</p>

              <div v-if="currentTeam.members.length" class="flex flex-wrap gap-2">
                <div v-for="member in currentTeam.members" :key="member.auth_user_id" class="inline-flex items-center gap-2 rounded-full bg-black/5 px-2.5 py-1">
                  <AppAvatar :path="member.avatar_path" :name="[member.first_name, member.last_name].filter(Boolean).join(' ')" size="xs" />
                  <span class="text-xs">{{ member.first_name }} {{ member.last_name }}</span>
                  <button
                    v-if="canManageTeams"
                    type="button"
                    class="text-black/40 transition hover:text-red-600"
                    :disabled="memberSavingKey === `${currentTeam.id}:${member.auth_user_id}`"
                    @click="deleteTeamMember(currentTeam.id, member.auth_user_id)"
                  >
                    <UIcon name="i-akar-icons-cross" class="size-3" />
                  </button>
                </div>
              </div>

              <p v-else class="text-xs text-black/45">Henüz üye yok.</p>

              <div v-if="canManageTeams && availableUsersForTeam(currentTeam.id).length" class="flex items-center gap-2">
                <select v-model="teamSelections[currentTeam.id]" class="min-w-0 flex-1 rounded-lg border border-black/10 bg-white px-3 py-2 outline-none">
                  <option value="">Kullanıcı seç</option>
                  <option v-for="user in availableUsersForTeam(currentTeam.id)" :key="user.auth_user_id" :value="user.auth_user_id">
                    {{ user.first_name }} {{ user.last_name }}
                  </option>
                </select>

                <button
                  type="button"
                  class="rounded-lg border border-black/10 px-3 py-2 disabled:opacity-50"
                  :disabled="!teamSelections[currentTeam.id] || memberSavingKey === `${currentTeam.id}:${teamSelections[currentTeam.id]}`"
                  @click="submitTeamMember(currentTeam.id)"
                >
                  Üye ekle
                </button>
              </div>

              <div v-if="canManageTeams" class="flex justify-end border-t border-black/10 pt-4">
                <button
                  type="button"
                  class="rounded-lg border border-red-200 px-3 py-2 text-red-700 disabled:opacity-50"
                  :disabled="teamDeletingId === currentTeam.id"
                  @click="requestDeleteCurrentTeam(currentTeam.id)"
                >
                  Takımı sil
                </button>
              </div>
            </div>
          </template>
        </div>
      </section>
    </template>
  </UModal>

  <UModal v-model:open="deleteOrgConfirmOpen" :ui="{ content: 'rounded-3xl overflow-hidden max-w-lg', overlay: 'backdrop-blur-sm bg-elevated/10' }">
    <template #content>
      <section class="space-y-5 p-5">
        <header class="space-y-2 border-b border-black/10 pb-4">
          <p class="font-semibold text-red-700">Organizasyonu sil</p>
          <p class="text-black/55">
            <strong>{{ orgForm.name || data?.organization?.name || "Bu organizasyon" }}</strong>
            kalıcı olarak silinecek.
          </p>
          <p class="text-black/45">Bu işlem kullanıcıları, takımları, talepleri, mesajları ve ilişkili dosyaları geri alınamaz şekilde kaldırır.</p>
        </header>

        <div class="rounded-2xl border border-red-200 bg-red-50/60 px-4 py-3 text-red-700">Bu işlem geri alınamaz.</div>

        <div class="flex justify-end gap-3">
          <button type="button" class="rounded-lg border border-black/10 px-3 py-2 text-black/70 disabled:opacity-50" :disabled="orgDeleting" @click="deleteOrgConfirmOpen = false">
            Vazgeç
          </button>
          <button type="button" class="rounded-lg bg-red-600 px-3 py-2 text-white disabled:opacity-50" :disabled="orgDeleting" @click="deleteOrganizationAccount">
            {{ orgDeleting ? "Siliniyor" : "Kalıcı olarak sil" }}
          </button>
        </div>
      </section>
    </template>
  </UModal>

  <UModal v-model:open="releaseNotesOpen" :ui="{ content: 'rounded-3xl overflow-hidden ', overlay: 'backdrop-blur-sm bg-elevated/10' }">
    <template #content>
      <section class="flex h-[50vh] flex-col">
        <header class="shrink-0 bg-desert-storm-50 border-b border-black/10 p-5">
          <div class="flex items-center justify-between gap-3">
            <div class="space-y-1">
              <p class="font-semibold">Sürüm notları</p>
              <p class="text-black/45">
                <template v-if="releases?.[0]?.published_at">
                  <NuxtTime :datetime="releases[0].published_at" locale="tr-TR" relative numeric="always" />
                  güncellendi
                </template>
              </p>
            </div>
            <button
              type="button"
              class="inline-flex size-9 items-center justify-center rounded-xl transition hover:bg-black/5"
              aria-label="Sürüm notlarını kapat"
              @click="releaseNotesOpen = false"
            >
              <UIcon name="i-akar-icons-cross" class="size-4" />
            </button>
          </div>
        </header>

        <div class="min-h-0 flex-1 overflow-y-auto">
          <div v-if="releases?.length === 0 && releasesPending" class="flex h-full items-center justify-center">
            <AppSpinner class="size-4 text-black/40" />
          </div>

          <div v-else-if="releases?.length" class="py-5 px-4">
            <article v-for="(release, index) in releases" :key="release.id" class="relative pl-6">
              <div class="absolute mt-1 left-0 flex h-full w-8 justify-center">
                <span class="mt-1 size-3 shrink-0 rounded-full bg-black"></span>
                <span v-if="index < releases.length - 1" class="absolute top-6 bottom-0 border-r border-dashed border-black/20"></span>
              </div>
              <div>
                <div class="px-5 pb-5">
                  <NuxtTime v-if="release.published_at" :datetime="release.published_at" locale="tr-TR" year="numeric" month="long" day="2-digit" class="font-semibold" />
                  <p class="text-black/50">{{ release.name || release.tag_name }}</p>
                </div>
                <div class="release-body pb-5 overflow-x-auto wrap-break-word text-black/50" v-html="renderReleaseBody(release.body)"></div>
              </div>
            </article>
          </div>
        </div>
      </section>
    </template>
  </UModal>
</template>

<style>
.premium-button {
  box-shadow:
    0 0 0 var(--button-outline, 0) var(--button-outline-color, #5c89de4d),
    inset 0 -1px 1px 0 var(--button-inner-shadow, rgba(38, 38, 44, 0.15)),
    inset 0 var(--button-shine-y, 1px) 0 0 var(--button-shine, hsla(0, 0%, 100%, 0.25)),
    0 1px 2px 0 var(--button-shadow, rgba(38, 38, 44, 0.25));
  background-color: var(--button-background, #0069fe);
  transform: scale(var(--button-scale, 1));
  transition-duration: 0.2s;
  transition-property: color, background-color, border-color, text-decoration-color, fill, stroke, opacity, box-shadow, transform, filter, backdrop-filter;
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
}

.premium-button:hover {
  --button-shadow: rgba(38, 38, 44, 0.5);
  --button-background: #3d8cfc;
}

.premium-button:active {
  --button-outline: 3px;
  --button-scale: 0.975;
}

.release-body a,
.release-body h5 {
  display: none;
  font-size: 0px;
}
.release-body h3 {
  font-weight: 600;
}
.release-body ul {
  margin-top: 0.5rem;
  margin-bottom: 0.5rem;
  padding-left: 2.5rem;
}
</style>
