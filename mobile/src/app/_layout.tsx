import { useIsRestoring } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { useColorScheme } from "react-native";
import { KeyboardProvider } from "react-native-keyboard-controller";

import { SessionProvider, useSession } from "@/features/auth/session";
import { persistOptions, queryClient } from "@/lib/query-client";

// The splash stays up until the stored session and the data last seen have been read.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <KeyboardProvider>
      <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
        <SessionProvider>
          <RootStack />
        </SessionProvider>
      </PersistQueryClientProvider>
    </KeyboardProvider>
  );
}

// Signed out, only the login screen is reachable; signed in, it is not. Signing in or out switches by itself.
function RootStack() {
  const scheme = useColorScheme();
  const { session, isLoading } = useSession();
  const isRestoring = useIsRestoring();
  const isReady = !isLoading && !isRestoring;

  useEffect(() => {
    if (isReady) SplashScreen.hide();
  }, [isReady]);

  if (!isReady) return null;

  return (
    <ThemeProvider value={scheme === "dark" ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={!!session} redirectTo="/login">
          <Stack.Screen name="(app)" />
        </Stack.Protected>
        <Stack.Protected guard={!session}>
          <Stack.Screen name="login" />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}
