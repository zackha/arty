<script setup lang="ts">
const { state } = useLandingDemo();

const chat = computed(() => state.chats.find((item) => item.with === state.chatWith)!);
const send = () => {
  const text = state.message.trim();
  if (!text) return;
  chat.value.messages.push({ text, mine: true, time: "şimdi" });
  chat.value.last = text;
  chat.value.time = "şimdi";
  state.message = "";
};
</script>

<template>
  <div class="flex w-85 shrink-0 flex-col border-r border-black/10 in-[.compact]:hidden">
    <LandingDemoListHead title="Mesajlar" />
    <div class="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
      <button
        v-for="item in state.chats"
        :key="item.with"
        type="button"
        class="hover:bg-desert-storm-50 block w-full cursor-pointer rounded-xl text-left"
        :aria-current="item === chat ? 'true' : undefined"
        @click="state.chatWith = item.with">
        <LandingDemoChat :chat="item" :active="item === chat" />
      </button>
    </div>
  </div>
  <LandingDemoConversation :messages="chat.messages" class="relative min-w-0 flex-1">
    <template #header>
      <div class="flex h-15 items-center gap-2.5 border-b border-black/10 bg-white/92 px-4 text-[0.9375rem] font-semibold">
        <LandingDemoAvatar :person="chat.with" :size="36" />
        {{ LANDING_PEOPLE[chat.with].name }}
        <span class="bg-desert-storm-50 ml-auto grid size-9 place-items-center rounded-full"><UiSystemIcon name="video.fill" weight="medium" class="size-4" /></span>
      </div>
    </template>
    <form class="mx-4 mb-4 flex h-12 items-center gap-2 rounded-full bg-white pr-1.5 pl-4.5 shadow-[0_1px_2px_rgb(0_0_0/0.1)]" @submit.prevent="send">
      <input v-model="state.message" placeholder="Mesaj yaz" aria-label="Mesaj" class="min-w-0 flex-1 outline-none placeholder:text-black/40" />
      <button
        type="submit"
        aria-label="Gönder"
        :disabled="!state.message.trim()"
        class="grid size-9 cursor-pointer place-items-center rounded-full bg-blue-500 text-white disabled:cursor-default disabled:bg-black/7 disabled:text-black/35">
        <UiSystemIcon name="paperplane.fill" weight="medium" class="size-3.75" />
      </button>
    </form>
  </LandingDemoConversation>
</template>
