const avatarColorClasses = [
  "bg-rose-500",
  "bg-orange-500",
  "bg-yellow-500",
  "bg-lime-500",
  "bg-emerald-500",
  "bg-cyan-500",
  "bg-sky-500",
  "bg-blue-500",
  "bg-indigo-500",
  "bg-violet-500",
  "bg-fuchsia-500",
  "bg-slate-500",
  "bg-stone-500",
] as const;

export const useAvatar = () => {
  const supabase = useSupabaseClient();

  const avatarUrl = (path?: string | null, bucket = "user-avatars") => {
    if (!path) return "";
    return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  };

  const avatarUi = (name?: string | null, ui: AvatarUi = {}) => {
    const seed = (name ?? "").trim() || "?";
    const index = Array.from(seed).reduce((sum, char) => sum + char.charCodeAt(0), 0) % avatarColorClasses.length;

    return {
      ...ui,
      root: [avatarColorClasses[index], ui.root].filter(Boolean).join(" "),
      fallback: ["text-white mt-px", ui.fallback].filter(Boolean).join(" "),
    } satisfies AvatarUi;
  };

  return {
    avatarUrl,
    avatarUi,
  };
};
