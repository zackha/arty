// The section under a line a little below the header, as the page scrolls. Sections must touch for one to stay current throughout.
export const useLandingSection = (ids: MaybeRefOrGetter<string[]>) => {
  const current = ref("");
  const line = 184;

  const update = () => {
    current.value =
      toValue(ids).find((id) => {
        const box = document.getElementById(id)?.getBoundingClientRect();
        return box && box.top <= line && box.bottom > line;
      }) ?? "";
  };
  onMounted(() => {
    update();
    addEventListener("scroll", update, { passive: true });
  });
  onBeforeUnmount(() => removeEventListener("scroll", update));

  return current;
};
