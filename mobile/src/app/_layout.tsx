import { useIsRestoring } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { useColorScheme } from "react-native";
import { KeyboardProvider } from "react-native-keyboard-controller";

import { LoginLinkProvider, useLoginLink } from "@/features/auth/login-link";
import { SessionProvider, useSession } from "@/features/auth/session";
import { persistOptions, queryClient } from "@/lib/query-client";
import { LaunchScreen } from "@/ui/launch-screen";

export default function RootLayout() {
  return (
    <KeyboardProvider>
      <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
        <SessionProvider>
          <LoginLinkProvider>
            <RootStack />
          </LoginLinkProvider>
        </SessionProvider>
      </PersistQueryClientProvider>
    </KeyboardProvider>
  );
}

// Signed out, only the login screen is reachable; signed in, it is not. Signing in or out switches by itself.
// The launch screen stays over the app until the stored session and the data last seen have been read, and while a
// login link that opened the app is being checked. Its icon lands on the login logo, which a failed link doesn't show.
function RootStack() {
  const scheme = useColorScheme();
  const { session, isLoading } = useSession();
  const loginLink = useLoginLink();
  const isRestoring = useIsRestoring();
  const isReady = !isLoading && !isRestoring;

  return (
    <LaunchScreen isReady={isReady && loginLink.status !== "verifying"} landsOnLogo={!session && loginLink.status === "idle"}>
      {isReady && (
        <ThemeProvider value={scheme === "dark" ? DarkTheme : DefaultTheme}>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Protected guard={!!session} redirectTo="/login">
              <Stack.Screen name="(app)" />
              {/* Over the tabs, so it opens from any of them. A clear background lets iOS 26 draw the sheet as Liquid Glass. */}
              <Stack.Screen
                name="account"
                options={{ presentation: "formSheet", sheetAllowedDetents: "fitToContents", sheetGrabberVisible: true, contentStyle: { backgroundColor: "transparent" } }}
              />
            </Stack.Protected>
            <Stack.Protected guard={!session}>
              <Stack.Screen name="login" />
            </Stack.Protected>
          </Stack>
        </ThemeProvider>
      )}
    </LaunchScreen>
  );
}
