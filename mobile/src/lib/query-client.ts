import { QueryClient, focusManager } from "@tanstack/react-query";
import { AppState } from "react-native";

export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1 } },
});

// React Native has no window focus: returning to the foreground counts as focus, so open screens refresh.
AppState.addEventListener("change", (state) => focusManager.setFocused(state === "active"));
