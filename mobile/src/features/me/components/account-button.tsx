import { Stack, useRouter } from "expo-router";

// The header's account button: opens the account sheet.
export function AccountButton() {
  const router = useRouter();

  return (
    <Stack.Toolbar placement="right">
      <Stack.Toolbar.Button icon="person.crop.circle" accessibilityLabel="Hesap" onPress={() => router.push("/account")} />
    </Stack.Toolbar>
  );
}
