import { isAuthApiError } from "@supabase/supabase-js";

import { supabase } from "@/lib/supabase";

// Where the login link brings people back: this app, by its scheme, as on the desktop app (an allowed redirect URL in
// Supabase). Written out rather than built with Linking.createURL, which adds the dev server's address in development.
const LOGIN_LINK = "arty://confirm";

export const isLoginLink = (url: string) => url.startsWith(LOGIN_LINK);

export async function signIn(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
}

// Emails a login link, to existing accounts only: people join Arty by invitation.
export async function sendLoginLink(email: string) {
  const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: false, emailRedirectTo: LOGIN_LINK } });
  if (error) throw error;
}

// Turns the link opened on this phone into a session. A link that expired comes back with an error instead of a code.
export async function completeLoginLink(url: string) {
  const code = new URL(url).searchParams.get("code");
  if (!code) throw new Error("The login link has no code.");
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) throw error;
}

// Signs out this device only; the cached data goes with the session (lib/query-client.ts).
export async function signOut() {
  await supabase.auth.signOut({ scope: "local" });
}

export const signInErrorMessage = (error: unknown) =>
  isAuthApiError(error) && error.code === "invalid_credentials" ? "E-posta veya şifre hatalı." : "Giriş yapılamadı. İnternetini kontrol edip tekrar dene.";

export function loginLinkErrorMessage(error: unknown) {
  if (!isAuthApiError(error)) return "Giriş bağlantısı gönderilemedi. İnternetini kontrol edip tekrar dene.";
  if (error.code === "otp_disabled") return "Bu e-postayla bir Arty hesabı yok.";
  if (error.code === "email_address_invalid") return "Geçerli bir e-posta adresi yaz.";
  if (error.code === "over_email_send_rate_limit" || error.code === "over_request_rate_limit") return "Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.";
  return "Giriş bağlantısı gönderilemedi. Biraz sonra tekrar dene.";
}
