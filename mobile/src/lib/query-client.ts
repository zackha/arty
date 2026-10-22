import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { QueryClient, focusManager } from "@tanstack/react-query";
import Constants from "expo-constants";
import Storage from "expo-sqlite/kv-store";
import { AppState } from "react-native";

import { supabase } from "./supabase";

// What was last seen stays on disk for a week: the app opens with it at once and refreshes it in the background.
const MAX_AGE = 7 * 24 * 60 * 60 * 1000;

export const queryClient = new QueryClient({
  // Kept in memory as long as on disk, or it would be dropped before it is saved.
  defaultOptions: { queries: { retry: 1, gcTime: MAX_AGE } },
});

export const persistOptions = {
  persister: createAsyncStoragePersister({ storage: Storage }),
  maxAge: MAX_AGE,
  // A new app version starts empty, as stored data may no longer fit its shape.
  buster: Constants.expoConfig?.version ?? "",
};

// React Native has no window focus: returning to the foreground counts as focus, so open screens refresh.
AppState.addEventListener("change", (state) => focusManager.setFocused(state === "active"));

// However the session ends (signed out here or from another device, or expired), nothing of the account stays behind.
supabase.auth.onAuthStateChange((event) => {
  if (event !== "SIGNED_OUT") return;
  queryClient.clear();
  void persistOptions.persister.removeClient();
});
