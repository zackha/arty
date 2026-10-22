import { isAuthApiError } from "@supabase/supabase-js";

import { supabase } from "@/lib/supabase";

export async function signIn(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
}

// Signs out this device only; the cached data goes with the session (lib/query-client.ts).
export async function signOut() {
  await supabase.auth.signOut({ scope: "local" });
}

export const signInErrorMessage = (error: unknown) =>
  isAuthApiError(error) && error.code === "invalid_credentials" ? "E-posta veya şifre hatalı." : "Giriş yapılamadı. Bağlantını kontrol edip tekrar dene.";
