import { isAuthApiError } from "@supabase/supabase-js";

import { queryClient } from "@/lib/query-client";
import { supabase } from "@/lib/supabase";

export async function signIn(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
}

// Signs out this device only. Cached data belonged to that user, so it goes too.
export async function signOut() {
  await supabase.auth.signOut({ scope: "local" });
  queryClient.clear();
}

export const signInErrorMessage = (error: unknown) =>
  isAuthApiError(error) && error.code === "invalid_credentials" ? "E-posta veya şifre hatalı." : "Giriş yapılamadı. Bağlantını kontrol edip tekrar dene.";
