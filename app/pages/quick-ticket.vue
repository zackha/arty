<script setup lang="ts">
// The desktop app's quick ticket window (electron/main.cjs): the new ticket form alone, opened from any app with a
// shortcut. Sending hides it at once; the app then says the ticket was made, or this brings the form back with its
// draft. Each time it comes back, typing goes on in the text.
definePageMeta({
  middleware: () => {
    if (!useDesktopPlatform().isElectron) return navigateTo("/");
  },
});

const user = useSupabaseUser();
const { me } = useWorkspace();
const { submitDraft } = useTickets();
const form = useTemplateRef<{ focus: () => void }>("form");

const onboardingDone = computed(() => Boolean(user.value?.user_metadata?.onboarding_done));

// The window first shows once its text can be typed into, or to say where to sign in; from then on, when asked to.
let shown = false;
const showFirst = () => {
  if (shown) return;
  shown = true;
  window.electron?.showQuickTicket?.();
};

const send = async () => {
  window.electron?.hideQuickTicket?.();
  try {
    const created = await submitDraft();
    const body = created.filesFailed ? `${created.title}\nDosyalar yüklenemedi.` : created.title;
    window.electron?.quickTicketCreated?.({ ticketId: created.id, number: created.number, title: `Talep oluşturuldu · #${created.number}`, body });
  } catch {
    window.electron?.showQuickTicket?.();
    push.error("Talep oluşturulamadı.");
  }
};

const onFocus = () => form.value?.focus();
// Esc hides the window, unless a menu, the mention list or the AI popover is open, which it closes first. It is caught
// before anything else sees it, since the editor marks every Esc as handled.
const onKeydown = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector('[role="listbox"], [role="dialog"]') && window.electron?.hideQuickTicket?.();
// The file picker takes the focus, which would hide the window: it stays while the picker is open.
const onPick = (e: Event) => e.target instanceof HTMLInputElement && e.target.type === "file" && window.electron?.holdQuickTicket?.(e.type === "click");
const PICK_EVENTS = ["click", "change", "cancel"];

onMounted(() => {
  if (!onboardingDone.value) showFirst();
  window.addEventListener("focus", onFocus);
  window.addEventListener("keydown", onKeydown, true);
  for (const event of PICK_EVENTS) document.addEventListener(event, onPick, true);
});

onBeforeUnmount(() => {
  window.removeEventListener("focus", onFocus);
  window.removeEventListener("keydown", onKeydown, true);
  for (const event of PICK_EVENTS) document.removeEventListener(event, onPick, true);
});
</script>

<template>
  <div class="h-screen bg-white">
    <TicketsCreateForm v-if="me" ref="form" class="h-full" @ready="showFirst" @submit="send" />
    <p v-else-if="!onboardingDone" class="flex h-full items-center justify-center p-6 text-center text-black/60">Hızlı talep için önce Arty'de oturum açın.</p>
  </div>
</template>
