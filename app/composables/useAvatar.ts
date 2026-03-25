const avatarPalettes = [
  ["bg-rose-300", "text-rose-700"],
  ["bg-orange-300", "text-orange-700"],
  ["bg-yellow-300", "text-yellow-700"],
  ["bg-lime-300", "text-lime-700"],
  ["bg-emerald-300", "text-emerald-700"],
  ["bg-cyan-300", "text-cyan-700"],
  ["bg-sky-300", "text-sky-700"],
  ["bg-blue-300", "text-blue-700"],
  ["bg-indigo-300", "text-indigo-700"],
  ["bg-violet-300", "text-violet-700"],
  ["bg-fuchsia-300", "text-fuchsia-700"],
  ["bg-slate-300", "text-slate-700"],
  ["bg-stone-300", "text-stone-700"],
] as const;

const cx = (...classes: Array<string | null | undefined>) => classes.filter(Boolean).join(" ");

export const useAvatar = () => {
  const supabase = useSupabaseClient();

  const avatarUrl = (path?: string | null, bucket = "user-avatars") => (path ? supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl : "");

  const avatarUi = (name?: string | null, ui: AvatarUi = {}) => {
    const palette = avatarPalettes[Array.from((name ?? "").trim() || "?").reduce((sum, char) => sum + char.charCodeAt(0), 0) % avatarPalettes.length]!;
    const [root, fallback] = palette;

    return {
      ...ui,
      root: cx(root, ui.root),
      fallback: cx(fallback, ui.fallback),
    } satisfies AvatarUi;
  };

  return {
    avatarUrl,
    avatarUi,
  };
};
