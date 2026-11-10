import { useMutation } from "@tanstack/react-query";
import { useLinkingURL } from "expo-linking";
import { createContext, use, useEffect, useRef, type ReactNode } from "react";

import { completeLoginLink, isLoginLink } from "./auth.api";
import { useSession } from "./session";

type LoginLink = { status: "idle" | "verifying" | "failed"; dismiss: () => void };

const LoginLinkContext = createContext<LoginLink>({ status: "idle", dismiss: () => {} });

// A login link opened on this phone, whether it launched the app or came in while it ran, becomes a session here. The
// session then switches the screens as any sign-in does; meanwhile the app knows a link is being checked, or failed.
export function LoginLinkProvider({ children }: { children: ReactNode }) {
  const url = useLinkingURL();
  const { session, isLoading } = useSession();
  const { mutate, isPending, isError, reset } = useMutation({ mutationFn: completeLoginLink });
  // Each link is handled once: its code works only once. Signed in, a link is passed over, and stays so after signing out.
  const handled = useRef<string | null>(null);

  useEffect(() => {
    if (!url || !isLoginLink(url) || handled.current === url || isLoading) return;
    handled.current = url;
    if (!session) mutate(url);
  }, [url, session, isLoading, mutate]);

  return <LoginLinkContext value={{ status: isPending ? "verifying" : isError ? "failed" : "idle", dismiss: reset }}>{children}</LoginLinkContext>;
}

export const useLoginLink = () => use(LoginLinkContext);
