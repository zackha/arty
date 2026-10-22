import { Stack } from "expo-router";

import { signOut } from "@/features/auth/auth.api";

import { useMe } from "../use-me";

// The header's account button: a native menu with who is signed in and a way out.
export function AccountMenu() {
  const { data: me } = useMe();

  return (
    <Stack.Toolbar placement="right">
      <Stack.Toolbar.Menu icon="person.crop.circle" title={me ? `${me.first_name} ${me.last_name} · ${me.email}` : undefined} accessibilityLabel="Hesap">
        <Stack.Toolbar.MenuAction icon="rectangle.portrait.and.arrow.right" destructive onPress={signOut}>
          Çıkış Yap
        </Stack.Toolbar.MenuAction>
      </Stack.Toolbar.Menu>
    </Stack.Toolbar>
  );
}
