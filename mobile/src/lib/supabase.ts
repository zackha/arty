import "react-native-url-polyfill/auto";
import "expo-sqlite/localStorage/install";

import { createClient } from "@supabase/supabase-js";
import { AppState } from "react-native";

import { env } from "./env";

// Set up as in Supabase's Expo quickstart: the session persists in localStorage (backed by expo-sqlite).
// PKCE: a login link carries a code that only this phone, which kept the matching verifier, can turn into a session.
export const supabase = createClient(env.supabaseUrl, env.supabaseKey, {
  auth: { storage: localStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false, flowType: "pkce" },
});

// Tokens refresh only while the app is in the foreground; coming back refreshes one that expired meanwhile.
AppState.addEventListener("change", (state) => (state === "active" ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh()));
