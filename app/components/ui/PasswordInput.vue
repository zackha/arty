<script setup lang="ts">
// A password field that can show what's typed and says when Caps Lock is on. Attributes go to the input itself.
defineOptions({ inheritAttrs: false });

const model = defineModel<string>({ required: true });
const input = ref<HTMLInputElement | null>(null);
const visible = ref(false);
const capsLock = ref(false);

const updateCapsLock = (event: KeyboardEvent) => (capsLock.value = event.getModifierState?.("CapsLock") ?? false);

defineExpose({ focus: () => input.value?.focus(), select: () => input.value?.select() });
</script>

<template>
  <div class="relative flex">
    <input ref="input" v-bind="$attrs" v-model="model" :type="visible ? 'text' : 'password'" class="input pr-11" @keydown="updateCapsLock" @keyup="updateCapsLock" />
    <button
      type="button"
      class="absolute top-1 right-1 grid size-9 cursor-pointer place-items-center rounded-full text-black/50 hover:bg-black/5 hover:text-black"
      :aria-label="visible ? 'Şifreyi gizle' : 'Şifreyi göster'"
      :aria-pressed="visible"
      @click="visible = !visible">
      <UiSystemIcon :name="visible ? 'eye.slash' : 'eye'" weight="medium" class="size-4.5" />
    </button>
  </div>
  <p v-if="capsLock" class="text-[0.8125rem] text-black/55">Caps Lock açık</p>
</template>
