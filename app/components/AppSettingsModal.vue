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

const { me, organization, users, teams, updateOrganization, createTeam, deleteTeam, addTeamMember, removeTeamMember } = useWorkspace();
const data = computed(() => (organization.value ? { organization: organization.value, users: users.value, teams: teams.value } : null));
const canManageTeams = computed(() => me.value?.role === "manager");

const profileOpen = ref(false);
const profileMode = ref<"create" | "edit">("edit");
const profileUserId = ref<string | null>(null);
const releaseNotesOpen = ref(false);
const activeSection = ref<"organization" | "users" | "teams" | "help">("organization");

const teamName = ref("");
const teamSaving = ref(false);
const teamDeletingId = ref("");
const memberSavingKey = ref("");
const teamSelections = reactive<Record<string, string>>({});

const orgSaving = ref(false);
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

const resetOrgTransient = () => {
  orgSelectedFile.value = null;
  if (orgPreviewUrl.value) URL.revokeObjectURL(orgPreviewUrl.value);
  orgPreviewUrl.value = "";
  orgRemoveLogo.value = false;
};

watch(
  () => [props.modelValue, data.value?.organization?.id] as const,
  ([isOpen]) => {
    if (!isOpen || !data.value?.organization) return;

    activeSection.value = "organization";

    orgForm.name = data.value.organization.name ?? "";
    orgForm.logoPath = data.value.organization.logo_path ?? "";
    initialOrgLogoPath.value = orgForm.logoPath;
    resetOrgTransient();
  },
  { immediate: true },
);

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

const orgLogoUrl = computed(() => {
  if (orgPreviewUrl.value) return orgPreviewUrl.value;
  if (!orgRemoveLogo.value && orgForm.logoPath) {
    return supabase.storage.from("org-logos").getPublicUrl(orgForm.logoPath).data.publicUrl;
  }
  return "";
});

const chooseOrgLogo = () => orgFileInput.value?.click();

const onOrgFileChange = (e: Event) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  if (!VALID_TYPES.includes(file.type) || file.size > MAX_SIZE) return;

  orgSelectedFile.value = file;
  orgRemoveLogo.value = false;
  orgPreviewUrl.value && URL.revokeObjectURL(orgPreviewUrl.value);
  orgPreviewUrl.value = URL.createObjectURL(file);
  (e.target as HTMLInputElement).value = "";

  void saveOrganizationInfo();
};

const markOrgLogoForRemoval = () => {
  orgSelectedFile.value = null;
  orgPreviewUrl.value = "";
  orgRemoveLogo.value = true;

  void saveOrganizationInfo();
};

const saveOrganizationInfo = async () => {
  if (!data.value?.organization?.id || !orgForm.name.trim()) return;

  if (orgSaving.value) {
    orgSaveQueued.value = true;
    return;
  }

  orgSaving.value = true;
  const previousName = data.value.organization.name ?? "";
  const previousLogoPath = data.value.organization.logo_path ?? "";

  try {
    const orgId = data.value.organization.id;
    const oldLogoPath = initialOrgLogoPath.value;
    const nextName = orgForm.name.trim();
    let newLogoPath = orgForm.logoPath;

    if (orgSelectedFile.value) {
      const ext = orgSelectedFile.value.name.split(".").pop()?.toLowerCase() || "png";
      newLogoPath = `${orgId}/logo-${Date.now()}.${ext}`;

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

    const message = error?.data?.statusMessage || error?.data?.message || error?.statusMessage || error?.message || "Bir hata oluştu.";
    toast.error(message);
  } finally {
    orgSaving.value = false;

    if (orgSaveQueued.value) {
      orgSaveQueued.value = false;
      void saveOrganizationInfo();
    }
  }
};

watch(
  () => orgForm.name,
  (nextName) => {
    if (!props.modelValue || !data.value?.organization) return;
    if (orgNameDebounceTimer) clearTimeout(orgNameDebounceTimer);

    orgNameDebounceTimer = setTimeout(() => {
      if (!props.modelValue || !data.value?.organization) return;

      const currentName = data.value.organization.name ?? "";
      if (!nextName.trim() || nextName.trim() === currentName) return;

      void saveOrganizationInfo();
    }, 450);
  },
);

onBeforeUnmount(() => {
  if (orgNameDebounceTimer) clearTimeout(orgNameDebounceTimer);
});

const availableUsersForTeam = (teamId: string) => {
  const team = teams.value.find((entry) => entry.id === teamId);
  const memberIds = new Set((team?.members ?? []).map((member) => member.auth_user_id));
  return users.value.filter((user) => !memberIds.has(user.auth_user_id));
};

const submitTeam = async () => {
  const name = teamName.value.trim();
  if (!name) return;

  teamSaving.value = true;

  try {
    await createTeam({ name });
    teamName.value = "";
  } catch (error: any) {
    const message = error?.data?.statusMessage || error?.data?.message || error?.statusMessage || error?.message || "Bir hata oluştu.";
    toast.error(message);
  } finally {
    teamSaving.value = false;
  }
};

const requestDeleteCurrentTeam = async (teamId: string) => {
  if (confirm("Takımı silmek istiyor musun?")) await deleteCurrentTeam(teamId);
};

const deleteCurrentTeam = async (teamId: string) => {
  teamDeletingId.value = teamId;

  try {
    await deleteTeam(teamId);
    delete teamSelections[teamId];
  } catch (error: any) {
    const message = error?.data?.statusMessage || error?.data?.message || error?.statusMessage || error?.message || "Bir hata oluştu.";
    toast.error(message);
  } finally {
    teamDeletingId.value = "";
  }
};

const submitTeamMember = async (teamId: string) => {
  const userId = teamSelections[teamId];
  if (!userId) return;

  memberSavingKey.value = `${teamId}:${userId}`;

  try {
    await addTeamMember(teamId, { userId });
    teamSelections[teamId] = "";
  } catch (error: any) {
    const message = error?.data?.statusMessage || error?.data?.message || error?.statusMessage || error?.message || "Bir hata oluştu.";
    toast.error(message);
  } finally {
    memberSavingKey.value = "";
  }
};

const deleteTeamMember = async (teamId: string, userId: string) => {
  memberSavingKey.value = `${teamId}:${userId}`;

  try {
    await removeTeamMember(teamId, userId);
  } catch (error: any) {
    const message = error?.data?.statusMessage || error?.data?.message || error?.statusMessage || error?.message || "Bir hata oluştu.";
    toast.error(message);
  } finally {
    memberSavingKey.value = "";
  }
};

const userTeams = (userId: string) => teams.value.filter((team) => team.members.some((member) => member.auth_user_id === userId));

const settingsSections = [
  { key: "users", label: "Kullanıcılar", icon: "i-akar-icons-person" },
  { key: "teams", label: "Takımlar", icon: "i-akar-icons-people-group" },
  { key: "help", label: "Yardım", icon: "i-akar-icons-question" },
] as const;

const { data: releases, pending: releasesPending, refresh: refreshReleases } = useFetch<GitHubRelease[]>("/api/releases");

const openReleaseNotes = async () => {
  releaseNotesOpen.value = true;
  await refreshReleases();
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
      <div class="overflow-y-auto h-168">
        <div v-if="data" class="flex h-full flex-row">
          <aside class="flex h-full flex-col border-r border-black/5 bg-desert-storm-50 p-3">
            <button
              type="button"
              class="mb-3 inline-flex size-9 items-center justify-center rounded-xl hover:bg-black/5 transition"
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
              :class="activeSection === section.key ? 'bg-black/5' : ' hover:bg-black/5'"
              @click="activeSection = section.key"
            >
              <UIcon :name="section.icon" class="size-3 shrink-0" />
              <span class="mt-0.5">{{ section.label }}</span>
            </button>
          </aside>

          <div class="flex w-full flex-col overflow-y-auto p-6">
            <div v-if="activeSection === 'organization'">
              <div class="flex items-center justify-between">
                <p class="font-semibold">Hesap Bilgileri</p>
                <AppSpinner v-if="orgSaving" class="size-4 text-black/40" />
              </div>

              <div class="flex pt-2 flex-col gap-4 items-center">
                <div class="relative group mb-2">
                  <UAvatar :src="orgLogoUrl" :alt="orgForm.name || data.organization.name" size="3xl" class="size-30 shadow-xl" />
                  <input ref="orgFileInput" type="file" accept="image/jpeg,image/png,image/webp,image/gif" class="hidden" @change="onOrgFileChange" />
                  <div class="absolute bottom-0 right-0">
                    <UPopover :content="{ side: 'bottom', align: 'start' }" :ui="{ content: 'rounded-xl ring-0 shadow-lg border border-black/10 bg-white p-1' }">
                      <button type="button" class="shadow-md cursor-pointer inline-flex p-1.5 rounded-full bg-white">
                        <UIcon name="i-akar-icons-pencil" class="size-3.5" />
                      </button>

                      <template #content="{ close }">
                        <div class="flex flex-col min-w-40">
                          <button
                            type="button"
                            class="flex items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-black/5 transition"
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
                            class="flex items-center gap-2 rounded-lg px-2.5 py-2 text-red-600 hover:bg-red-50 transition"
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

                <div class="flex w-full flex-col space-y-1 rounded-lg border border-black/15 p-2.5">
                  <label class="text-black/40">Organizasyon adı</label>
                  <input v-model="orgForm.name" placeholder="Organizasyon adı" class="w-full outline-none" />
                </div>

                <div class="w-full space-y-4">
                  <div class="rounded-xl border border-black/10 bg-desert-storm-50 px-4 py-3">
                    <div class="flex items-center justify-between gap-4">
                      <div class="gap-1 flex flex-col">
                        <p class="font-semibold">Raysdesk Free</p>
                        <p class="text-black/45">5 kullanıcıya kadar ücretsiz</p>
                      </div>
                      <div class="text-right flex flex-col">
                        <div class="text-black/50">Kullanıcı</div>
                        <div class="text-lg">{{ data.users.length }}</div>
                      </div>
                    </div>
                  </div>

                  <div class="rounded-xl border border-black/10 bg-desert-storm-50 p-4">
                    <div class="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                      <div class="flex flex-col gap-1">
                        <p class="font-semibold">Raysdesk PRO planına geç</p>
                        <p class="text-black/45">$12 kullanıcı/ay</p>
                      </div>

                      <button type="button" class="rounded-full premium-button px-4 py-2 text-white font-semibold cursor-pointer">
                        <p class="mt-0.5">Şimdi yükselt</p>
                      </button>
                    </div>

                    <div class="my-4 h-px bg-black/10" />

                    <div class="mt-4 space-y-2 text-black/80">
                      <div class="flex items-center gap-2">
                        <UIcon name="i-akar-icons-check-box-fill" class="size-4 shrink-0 text-blue-500" /><span class="mt-0.5">Ücretsiz plandaki tüm özellikler</span>
                      </div>
                      <div class="flex items-center gap-2">
                        <UIcon name="i-akar-icons-check-box-fill" class="size-4 shrink-0 text-blue-500" /><span class="mt-0.5">Sınırsız talep oluştur</span>
                      </div>
                      <div class="flex items-center gap-2">
                        <UIcon name="i-akar-icons-check-box-fill" class="size-4 shrink-0 text-blue-500" /><span class="mt-0.5">Ekibinle mesajlaş, grup mesajları oluştur</span>
                      </div>
                      <div class="flex items-center gap-2">
                        <UIcon name="i-akar-icons-check-box-fill" class="size-4 shrink-0 text-blue-500" /><span class="mt-0.5">Sınırsız dosya ekleri</span>
                      </div>
                      <div class="flex items-center gap-2">
                        <UIcon name="i-akar-icons-check-box-fill" class="size-4 shrink-0 text-blue-500" /><span class="mt-0.5">Öncelikli destek</span>
                      </div>
                      <div class="flex items-center gap-2">
                        <UIcon name="i-akar-icons-check-box-fill" class="size-4 shrink-0 text-blue-500" /><span class="mt-0.5">Yeni özelliklere erken erişim</span>
                      </div>
                    </div>
                  </div>

                  <div class="rounded-xl border border-red-200 bg-red-50/40 p-4">
                    <div class="flex items-center justify-between gap-3">
                      <div class="flex flex-col gap-1">
                        <p class="font-semibold text-red-700">Hesabı Sil</p>
                        <p class="text-red-600/80">Bu demo alandır. Hesap silme işlemi şu anda altyapıya bağlı değil.</p>
                      </div>
                      <button type="button" class="rounded-lg border border-red-200 px-3 py-2 text-red-700">Sil</button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div v-else-if="activeSection === 'users'">
              <p class="font-semibold">{{ data.users.length }} kullanıcı</p>

              <div class="flex flex-col bg-black/5 p-2 rounded-xl">
                <button @click="openUserCreate" class="flex cursor-pointer items-center p-3 rounded-lg hover:bg-black/5 space-x-2">
                  <div class="flex size-7 text-2xl items-center justify-center rounded-full bg-[#e1e1e1] text-[#a3a3a3]" aria-hidden="true"><span class="mt-0.5">+</span></div>
                  <div>Kullanıcı ekle</div>
                </button>

                <button
                  v-for="user in data.users"
                  :key="user.auth_user_id"
                  type="button"
                  class="flex space-x-7 p-3 rounded-lg hover:bg-black/5 justify-between w-full text-left cursor-pointer"
                  @click="openUserEdit(user.auth_user_id)"
                >
                  <div class="flex space-x-2">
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
            </div>

            <div v-else-if="activeSection === 'teams'">
              <p class="font-semibold">{{ data.teams.length }} takım</p>

              <div v-if="canManageTeams" class="flex items-center gap-2 rounded-xl border border-black/10 p-2">
                <UInput v-model="teamName" class="flex-1" placeholder="Takım adı" :disabled="teamSaving" @keydown.enter.prevent="submitTeam" />
                <button type="button" class="rounded-lg bg-black px-3 py-2 text-white disabled:opacity-50" :disabled="teamSaving || !teamName.trim()" @click="submitTeam">
                  Ekle
                </button>
              </div>

              <div class="flex flex-col">
                <div v-for="team in data.teams" :key="team.id" class="rounded-xl border border-black/10 p-3">
                  <div class="flex items-center justify-between gap-3">
                    <div>
                      <p class="font-semibold">{{ team.name }}</p>
                      <p class="text-xs text-black/50">{{ team.members.length }} üye</p>
                    </div>

                    <button
                      v-if="canManageTeams"
                      type="button"
                      class="rounded-lg px-2 py-1 text-xs text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                      :disabled="teamDeletingId === team.id"
                      @click="requestDeleteCurrentTeam(team.id)"
                    >
                      Sil
                    </button>
                  </div>

                  <div v-if="team.members.length" class="flex flex-wrap gap-2">
                    <div v-for="member in team.members" :key="member.auth_user_id" class="inline-flex items-center gap-2 rounded-full bg-black/5 px-2.5 py-1">
                      <AppAvatar :path="member.avatar_path" :name="[member.first_name, member.last_name].filter(Boolean).join(' ')" size="xs" />
                      <span class="text-xs">{{ member.first_name }} {{ member.last_name }}</span>
                      <button
                        v-if="canManageTeams"
                        type="button"
                        class="text-black/40 transition hover:text-red-600"
                        :disabled="memberSavingKey === `${team.id}:${member.auth_user_id}`"
                        @click="deleteTeamMember(team.id, member.auth_user_id)"
                      >
                        <UIcon name="i-akar-icons-cross" class="size-3" />
                      </button>
                    </div>
                  </div>

                  <p v-else class="text-xs text-black/45">Henüz üye yok.</p>

                  <div v-if="canManageTeams && availableUsersForTeam(team.id).length" class="flex items-center gap-2">
                    <select v-model="teamSelections[team.id]" class="min-w-0 flex-1 rounded-lg border border-black/10 bg-white px-3 py-2 outline-none">
                      <option value="">Kullanıcı seç</option>
                      <option v-for="user in availableUsersForTeam(team.id)" :key="user.auth_user_id" :value="user.auth_user_id">{{ user.first_name }} {{ user.last_name }}</option>
                    </select>

                    <button
                      type="button"
                      class="rounded-lg border border-black/10 px-3 py-2 disabled:opacity-50"
                      :disabled="!teamSelections[team.id] || memberSavingKey === `${team.id}:${teamSelections[team.id]}`"
                      @click="submitTeamMember(team.id)"
                    >
                      Üye ekle
                    </button>
                  </div>
                </div>

                <p v-if="!data.teams.length" class="rounded-xl border border-dashed border-black/10 px-3 py-4 text-black/45">Henüz takım yok.</p>
              </div>
            </div>

            <div v-else class="space-y-4">
              <div class="flex flex-col items-center">
                <p class="font-semibold">Raysdesk</p>
                <p class="text-black/40">v{{ appVersion }}</p>
                <img src="/eye.png" alt="Raysdesk" class="size-66 rounded-xl object-cover" />
              </div>

              <div class="mt-4 flex flex-col gap-3">
                <a
                  href="mailto:zckhtln@icloud.com?subject=Raysdesk%20İletişim"
                  class="rounded-md flex flex-col bg-desert-storm-50 border border-black/5 p-3 gap-1 hover:bg-black/5"
                >
                  <span class="font-semibold text-black/60">İletişim</span>
                  <span class="text-black/40">Destek ve genel sorular için bize yaz.</span>
                </a>
                <a
                  href="mailto:zckhtln@icloud.com?subject=Raysdesk%20Geri%20Bildirim&body=Geri%20bildiriminizi%20buraya%20yazabilirsiniz."
                  class="rounded-md flex flex-col bg-desert-storm-50 border border-black/5 p-3 gap-1 hover:bg-black/5"
                >
                  <span class="font-semibold text-black/60">Geri bildirim</span>
                  <span class="text-black/40">Öneri ve düşüncelerinizi bizimle paylaş.</span>
                </a>
                <button type="button" class="rounded-md flex flex-col bg-desert-storm-50 border border-black/5 p-3 gap-1 hover:bg-black/5 text-left" @click="openReleaseNotes">
                  <span class="font-semibold text-black/60">Sürüm notları</span>
                  <span class="text-black/40">Raysdesk'in en son güncellemelerinin sürüm notları</span>
                </button>
              </div>
              <p class="text-black/50 mx-3">© {{ new Date().getFullYear() }} Raysdesk LLC</p>
            </div>
          </div>
        </div>

        <AppProfileModal v-model="profileOpen" :mode="profileMode" :user-id="profileUserId" :users="data?.users" :org-id="data?.organization?.id" />
      </div>
    </template>
  </UModal>

  <UModal v-model:open="releaseNotesOpen" :ui="{ content: 'rounded-3xl overflow-hidden ', overlay: 'backdrop-blur-sm bg-elevated/10' }">
    <template #content>
      <div class="max-h-[75vh] overflow-y-auto p-5 space-y-5">
        <div class="flex items-center justify-between gap-3 border-b border-black/10 pb-3">
          <div>
            <p class="font-semibold">Sürüm notları</p>
            <p class="text-black/45">Raysdesk'in en son güncellemelerinin sürüm notları</p>
          </div>
          <button
            type="button"
            class="inline-flex size-9 items-center justify-center rounded-xl hover:bg-black/5 transition"
            aria-label="Sürüm notlarını kapat"
            @click="releaseNotesOpen = false"
          >
            <UIcon name="i-akar-icons-cross" class="size-4" />
          </button>
        </div>

        <AppSpinner v-if="releases?.length === 0 && releasesPending" class="size-4 text-black/40" />

        <div v-else-if="releases?.length" v-for="release in releases" :key="release.id" class="flex flex-col">
          <NuxtTime v-if="release.published_at" :datetime="release.published_at" locale="tr-TR" year="numeric" month="long" day="2-digit" class="font-semibold" />
          <p class="text-black/50">{{ release.name || release.tag_name }}</p>
          <div class="release-body mt-3 overflow-x-auto wrap-break-word text-black/80" v-html="renderReleaseBody(release.body)"></div>
        </div>
      </div>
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
  padding-left: 2.5rem;
}
</style>
