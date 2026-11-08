<script setup lang="ts">
useSeoMeta({ title: "Arty" });
definePageMeta({ middleware: "auth" });

const supabase = useSupabaseClient();
const requestFetch = useRequestFetch();
const { signOut } = useAuth();
const { updateMe, updateOrganization, updateUser } = useWorkspace();
const { uploadUserAvatar, uploadOrgLogo, uploadAndSave } = useFileStorage();

const authUser = (await supabase.auth.getUser()).data.user;
const authEmail = `${authUser?.email ?? ""}`.trim();
const initialName =
  authEmail
    .split("@")[0]
    ?.replace(/[._-]+/g, " ")
    .trim() || "";
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const state = reactive({
  step: 1 as 1 | 2,
  pending: false,
  deleting: false,
  checkingInvite: false,
  name: initialName,
  organizationName: `${initialName} Organizasyonu`.trim(),
  logoFile: null as File | null,
  logoPreview: "",
  avatarFile: null as File | null,
  avatarPreview: "",
  inviteEmail: "",
  inviteRole: "staff" as AppRole,
  invites: [] as OnboardingInvite[],
});

const busy = computed(() => state.pending || state.deleting || state.checkingInvite);
const canAddInvite = computed(() => emailPattern.test(state.inviteEmail.trim()));
const canSubmit = computed(
  () =>
    Boolean(state.name.trim() && state.organizationName.trim()) &&
    !busy.value &&
    state.invites.every((invite) => !invite.email.trim() || Boolean(invite.firstName.trim() && emailPattern.test(invite.email.trim()))),
);

const splitName = (value: string) => {
  const [firstName = "", ...rest] = value.trim().split(/\s+/).filter(Boolean);
  return { firstName, lastName: rest.join(" ") || firstName };
};

const preview = (current: string, file: File | null) => {
  if (current) URL.revokeObjectURL(current);
  return file ? URL.createObjectURL(file) : "";
};

const inferName = (email: string) =>
  email
    .trim()
    .split("@")[0]
    ?.replace(/[._-]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0]?.toUpperCase() + part.slice(1))
    .join(" ") || "";

const setLogo = (file: File | null) => {
  state.logoFile = file;
  state.logoPreview = preview(state.logoPreview, file);
};

const setAvatar = (file: File | null) => {
  state.avatarFile = file;
  state.avatarPreview = preview(state.avatarPreview, file);
};

const setInviteAvatar = (invite: OnboardingInvite, file: File | null) => {
  invite.avatarFile = file;
  invite.avatarPreview = preview(invite.avatarPreview, file);
};

const inviteNameRefs = ref<Array<HTMLInputElement | null>>([]);
const editingInviteIndex = ref<number | null>(null);

const toggleInviteEdit = async (index: number) => {
  if (editingInviteIndex.value === index) {
    editingInviteIndex.value = null;
    return;
  }

  editingInviteIndex.value = index;
  await nextTick();
  inviteNameRefs.value[index]?.focus();
};

const fillInviteName = (invite: OnboardingInvite) => {
  if (!invite.firstName.trim()) invite.firstName = inferName(invite.email);
  invite.lastName = "";
};

const addInvite = async () => {
  const email = state.inviteEmail.trim().toLowerCase();
  if (!emailPattern.test(email)) return push.error("Lütfen geçerli bir e-posta adresi girin.");
  if (email === authEmail.toLowerCase() || state.invites.some((invite) => invite.email.trim().toLowerCase() === email)) {
    return push.error("Bu e-posta adresi zaten listede yer alıyor.");
  }

  state.checkingInvite = true;

  try {
    const result = await requestFetch<{ exists: boolean }>("/api/onboarding/email-exists", { method: "POST", body: { email } });
    if (result.exists) return push.error("Bu e-posta adresi sistemde kayıtlı. Mevcut kullanıcılar eklenemez.");

    state.invites.push({
      firstName: inferName(email),
      lastName: "",
      email,
      role: state.inviteRole,
      avatarFile: null,
      avatarPreview: "",
    });

    state.inviteEmail = "";
    state.inviteRole = "staff";
    editingInviteIndex.value = null;
  } catch (error: any) {
    push.error(error?.data?.statusMessage || error?.message || "E-posta adresi doğrulanırken bir sorun oluştu.");
  } finally {
    state.checkingInvite = false;
  }
};

const deleteAccount = async () => {
  if (busy.value) return;
  if (import.meta.client && !window.confirm("Hesabın kalıcı olarak silinecek ve çıkış yapılacak. Devam etmek istiyor musun?")) return;

  state.deleting = true;

  try {
    await requestFetch("/api/onboarding/delete", { method: "DELETE" });
    await signOut();
    await navigateTo("/login");
  } catch (error: any) {
    push.error(error?.data?.statusMessage || error?.message || "Hesap silme işlemi tamamlanamadı.");
  } finally {
    state.deleting = false;
  }
};

const submit = async () => {
  if (!state.name.trim() || !state.organizationName.trim()) return;
  if (state.step === 1) return void (state.step = 2);

  const owner = splitName(state.name);
  const users = state.invites
    .map((invite) => {
      const user = splitName(invite.firstName);
      return {
        firstName: user.firstName,
        lastName: user.lastName,
        email: invite.email.trim(),
        role: invite.role,
      };
    })
    .filter((invite) => invite.firstName || invite.email);

  if (new Set(users.map((invite) => invite.email.toLowerCase())).size !== users.length) {
    return push.error("Aynı e-posta adresi birden fazla kez eklenemez.");
  }

  if (users.some((invite) => !invite.firstName || !emailPattern.test(invite.email))) {
    return push.error("Lütfen tüm kullanıcılar için geçerli bir e-posta adresi girin.");
  }

  state.pending = true;

  try {
    const result = await requestFetch<{ orgId: string; ownerUserId: string; createdUsers: OnboardingCreatedUser[] }>("/api/onboarding/complete", {
      method: "POST",
      body: { firstName: owner.firstName, lastName: owner.lastName, organizationName: state.organizationName.trim(), users },
    });

    const saveOwner = (avatarPath?: string) => updateMe({ firstName: owner.firstName, lastName: owner.lastName, avatarPath });
    if (state.avatarFile) await uploadAndSave("user-avatars", uploadUserAvatar(result.orgId, result.ownerUserId, state.avatarFile), saveOwner);
    else await saveOwner();

    const saveOrganization = (logoPath?: string) => updateOrganization({ name: state.organizationName.trim(), logoPath });
    if (state.logoFile) await uploadAndSave("org-logos", uploadOrgLogo(result.orgId, state.logoFile), saveOrganization);
    else await saveOrganization();

    const createdByEmail = new Map(result.createdUsers.map((user) => [user.email.toLowerCase(), user]));

    await Promise.all(
      state.invites.flatMap((invite) => {
        if (!invite.avatarFile) return [];
        const created = createdByEmail.get(invite.email.trim().toLowerCase());
        if (!created) return [];
        const file = invite.avatarFile;
        return [
          uploadAndSave("user-avatars", uploadUserAvatar(result.orgId, created.auth_user_id, file), (avatarPath) =>
            updateUser(created.auth_user_id, {
              firstName: created.first_name,
              lastName: created.last_name,
              email: created.email,
              role: created.role,
              description: created.description ?? undefined,
              avatarPath,
            }),
          ),
        ];
      }),
    );

    await supabase.auth.refreshSession();
    await navigateTo("/");
  } catch (error: any) {
    push.error(error?.data?.statusMessage || error?.message || "Kurulum işlemi tamamlanamadı.");
  } finally {
    state.pending = false;
  }
};
</script>

<template>
  <UiAuthLayout>
    <section class="container my-auto flex h-full min-h-0 w-full px-6 py-10 sm:px-10">
      <form class="relative flex h-full min-h-0 w-full flex-col overflow-hidden rounded-3xl bg-white shadow-xl" data-reveal @submit.prevent="submit">
        <div class="absolute top-10 left-6 z-10 sm:top-12 sm:left-12">
          <img src="/logo.svg" alt="Arty" class="size-18" />
        </div>

        <div class="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 py-10 sm:px-12 sm:py-12">
          <div class="mx-auto mt-24 w-full max-w-md sm:mt-28">
            <h1 class="text-4xl font-bold tracking-tight text-black">
              {{ state.step === 1 ? "Ekibinizin çalışma alanını kişiselleştirin" : "Ekibinizi davet edin" }}
            </h1>
            <p class="mt-2 text-base leading-6 tracking-tight">
              {{ state.step === 1 ? "İlk ayarları girin, kalan her şey hazır." : "İstersen şimdi kullanıcı ekle, istersen bu adımı boş geç." }}
            </p>

            <Transition name="step" mode="out-in">
              <div v-if="state.step === 1" class="mt-8 space-y-6">
                <UiImageUploadField
                  :preview-url="state.logoPreview"
                  :preview-alt="state.organizationName"
                  select-label="Logo seç"
                  remove-label="Logoyu kaldır"
                  @select="setLogo"
                  @remove="setLogo(null)">
                  <template #preview>
                    <UiAvatar :src="state.logoPreview" :alt="state.organizationName" size="3xl" class="size-28 shadow-xl" />
                  </template>
                </UiImageUploadField>

                <div class="space-y-2 text-left">
                  <label class="block px-1 font-medium text-black">Organizasyon Adı</label>
                  <input
                    v-model="state.organizationName"
                    maxlength="200"
                    placeholder="Çalışma alanınızın adı..."
                    class="h-14 w-full rounded-xl border border-black/10 bg-white px-4 text-base text-zinc-900 transition outline-none focus:border-black/25 focus:shadow" />
                </div>

                <div class="space-y-2 text-left">
                  <label class="block px-1 font-medium text-black">Adınız ve Soyadınız</label>
                  <input
                    v-model="state.name"
                    maxlength="200"
                    placeholder="Sizin adınız ve soyadınız..."
                    class="h-14 w-full rounded-xl border border-black/10 bg-white px-4 text-base text-zinc-900 transition outline-none focus:border-black/25 focus:shadow" />
                </div>
              </div>

              <div v-else class="mt-8 space-y-4">
                <div class="flex h-12 gap-3">
                  <div class="flex flex-1 gap-3 rounded-full border border-black/10 bg-white px-4 transition focus-within:border-black/25 focus-within:shadow">
                    <input v-model="state.inviteEmail" type="email" maxlength="255" placeholder="E-posta adresi" class="flex-1 outline-none" />
                    <select v-model="state.inviteRole" class="font-medium outline-none">
                      <option value="staff">Üye</option>
                      <option value="manager">Admin</option>
                    </select>
                  </div>
                  <button type="button" class="rounded-full bg-black px-5 font-medium text-white disabled:opacity-50" :disabled="busy || !canAddInvite" @click="addInvite">
                    Ekle
                  </button>
                </div>
                <div class="mt-8 space-y-4 px-2">
                  <div class="flex font-semibold">Kullanıcılar</div>
                  <div class="flex items-center justify-center gap-6">
                    <UiImageUploadField
                      :preview-url="state.avatarPreview"
                      preview-alt="Profil avatarı"
                      select-label="Avatar seç"
                      remove-label="Avatarı kaldır"
                      @select="setAvatar"
                      @remove="setAvatar(null)">
                      <template #preview>
                        <UiAvatar :src="state.avatarPreview" :name="state.name || authEmail" size="3xl" class="size-18" />
                      </template>
                    </UiImageUploadField>

                    <div class="flex flex-1 items-center justify-between gap-4 text-left font-medium">
                      <div class="flex flex-col">
                        <p class="text-base">{{ state.name.trim() }}</p>
                        <p class="text-sm text-black/50">{{ authEmail }}</p>
                      </div>
                      <p class="rounded-full border border-black/5 bg-black/5 px-2 py-1 text-xs font-semibold">Admin</p>
                    </div>
                  </div>
                  <div v-for="(invite, index) in state.invites" :key="index" class="flex items-center justify-center gap-6">
                    <UiImageUploadField
                      :preview-url="invite.avatarPreview"
                      preview-alt="Kullanıcı avatarı"
                      select-label="Avatar seç"
                      remove-label="Avatarı kaldır"
                      @select="setInviteAvatar(invite, $event)"
                      @remove="setInviteAvatar(invite, null)">
                      <template #preview>
                        <UiAvatar :src="invite.avatarPreview" :name="invite.firstName.trim() || invite.email" size="3xl" class="size-18" />
                      </template>
                    </UiImageUploadField>
                    <div class="flex flex-1 items-center justify-between gap-4 text-left font-medium">
                      <div v-if="editingInviteIndex !== index" class="flex flex-col">
                        <p class="text-base">{{ invite.firstName.trim() }}</p>
                        <p class="text-sm text-black/50">{{ invite.email.trim() }}</p>
                      </div>

                      <div v-else class="flex h-12 gap-3">
                        <input
                          v-model="invite.firstName"
                          :ref="(element) => (inviteNameRefs[index] = element as HTMLInputElement | null)"
                          maxlength="100"
                          placeholder="Ad soyad"
                          class="rounded-full border border-black/10 bg-white px-4 transition outline-none focus:border-black/25 focus:shadow" />
                        <div class="flex flex-1 gap-3 rounded-full border border-black/10 bg-white px-4 transition focus-within:border-black/25 focus-within:shadow">
                          <input v-model="invite.email" type="email" maxlength="255" placeholder="E-posta" class="flex-1 outline-none" @blur="fillInviteName(invite)" />
                          <select v-model="invite.role" class="font-medium outline-none">
                            <option value="staff">Üye</option>
                            <option value="manager">Admin</option>
                          </select>
                        </div>
                      </div>

                      <button
                        v-if="editingInviteIndex === index"
                        type="button"
                        class="flex size-10 items-center justify-center rounded-full text-black/50 transition hover:text-black disabled:opacity-50"
                        :disabled="busy"
                        @click="toggleInviteEdit(index)">
                        <span class="text-2xl leading-none">×</span>
                      </button>

                      <UPopover v-else :content="{ side: 'bottom', align: 'end' }" :ui="{ content: 'rounded-2xl border border-black/10 p-1 shadow-lg' }">
                        <button type="button" class="cursor-pointer text-black/50 hover:text-black disabled:opacity-50" :disabled="busy">
                          <UiSystemIcon name="ellipsis" weight="medium" class="size-6" />
                        </button>

                        <template #content="{ close }">
                          <div class="flex min-w-32 flex-col">
                            <button
                              type="button"
                              class="flex items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-black/5"
                              @click="
                                toggleInviteEdit(index);
                                close();
                              ">
                              {{ editingInviteIndex === index ? "Kapat" : "Düzenle" }}
                            </button>
                            <button
                              type="button"
                              class="flex items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                              @click="
                                if (editingInviteIndex === index) editingInviteIndex = null;
                                state.invites.splice(index, 1);
                                close();
                              ">
                              Sil
                            </button>
                          </div>
                        </template>
                      </UPopover>
                    </div>
                  </div>
                </div>
              </div>
            </Transition>
          </div>
        </div>

        <div class="flex shrink-0 items-center justify-between gap-3 border-t border-black/6 bg-zinc-50 px-6 py-4 sm:px-8">
          <button
            v-if="state.step === 1"
            type="button"
            class="flex h-12 cursor-pointer items-center justify-center gap-2 px-5 font-semibold text-black/50 transition disabled:opacity-50"
            :disabled="busy"
            @click="deleteAccount">
            {{ state.deleting ? "Siliniyor..." : "Hesabımı sil" }}
          </button>

          <button
            v-else
            type="button"
            class="flex h-12 cursor-pointer items-center justify-center gap-2 px-5 font-semibold transition disabled:opacity-50"
            :disabled="busy"
            @click="state.step = 1">
            <UiSystemIcon name="arrow.left" weight="bold" class="size-3" />
            <span>Geri</span>
          </button>

          <button type="submit" class="flex h-12 cursor-pointer items-center justify-center gap-2 px-5 font-semibold transition disabled:opacity-50" :disabled="!canSubmit">
            <span>{{ state.step === 1 ? "Devam" : state.pending ? "Oluşturuluyor" : "Kurulumu tamamla" }}</span>
            <UiSpinner v-if="state.pending" class="size-3" />
            <UiSystemIcon v-else name="chevron.right" weight="bold" class="size-3" />
          </button>
        </div>
      </form>
    </section>
  </UiAuthLayout>
</template>
