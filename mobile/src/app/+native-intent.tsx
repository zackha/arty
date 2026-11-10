import type { NativeIntent } from "expo-router";

import { isLoginLink } from "@/features/auth/auth.api";

// A login link is not a screen: LoginLinkProvider (features/auth/login-link.tsx) turns it into a session and the app
// stays where it is. Every other link opens its route.
export const redirectSystemPath: NativeIntent["redirectSystemPath"] = ({ path }) => (isLoginLink(path) ? null : path);
