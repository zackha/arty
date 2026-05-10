// Promise-based confirm dialog. Pair with <UiConfirmDialog /> mounted globally.
//
// Usage:
//   const { confirm } = useConfirm();
//   if (!(await confirm({ title: "Bu kayıt silinsin mi?", tone: "danger" }))) return;

export type ConfirmTone = "default" | "danger";

export type ConfirmOptions = {
  title: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  tone?: ConfirmTone;
};

type ConfirmState = ConfirmOptions & {
  open: boolean;
  resolve: ((value: boolean) => void) | null;
};

const initialState = (): ConfirmState => ({ open: false, title: "", resolve: null });

export const useConfirm = () => {
  const state = useState<ConfirmState>("ui:confirm", initialState);

  const confirm = (opts: ConfirmOptions) =>
    new Promise<boolean>((resolve) => {
      state.value = { ...opts, open: true, resolve };
    });

  const respond = (ok: boolean) => {
    state.value.resolve?.(ok);
    state.value = initialState();
  };

  return { state, confirm, respond };
};
