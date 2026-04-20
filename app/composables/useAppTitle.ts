export const useAppTitle = (title: MaybeRefOrGetter<string | null | undefined>) => {
  const { unreadCount } = useMessages();

  useSeoMeta({
    title: () => {
      const value = toValue(title) || "Arty";
      return unreadCount.value ? `(${unreadCount.value}) ${value}` : value;
    },
  });
};
