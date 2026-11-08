import { Button, Host } from "@expo/ui/swift-ui";
import { personName } from "@shared/utils/person";
import { buttonStyle, controlSize } from "@expo/ui/swift-ui/modifiers";
import { StyleSheet, Text, View, useColorScheme } from "react-native";

import { signOut } from "@/features/auth/auth.api";
import { useMe } from "@/features/me/use-me";
import { colors, type } from "@/lib/theme";
import { Avatar } from "@/ui/avatar";

// Who is signed in and a way out, in the system's form sheet (Liquid Glass on iOS 26), sized to its content.
export default function AccountSheet() {
  useColorScheme();
  const { data: me } = useMe();
  if (!me) return null;

  const name = personName(me);
  const organization = (me.organization as { name?: string } | null)?.name;

  return (
    <View style={styles.sheet}>
      <Avatar name={name} path={me.avatar_path} size={72} />
      <Text style={styles.name}>{name}</Text>
      <Text style={styles.detail}>{organization ? `${me.email} · ${organization}` : me.email}</Text>
      <Host matchContents style={styles.button}>
        <Button role="destructive" label="Çıkış Yap" onPress={signOut} modifiers={[buttonStyle("glass"), controlSize("large")]} />
      </Host>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { alignItems: "center", paddingTop: 32, paddingHorizontal: 20, paddingBottom: 12 },
  name: { ...type.title3, color: colors.label, marginTop: 12 },
  detail: { ...type.subheadline, color: colors.secondaryLabel, marginTop: 4, textAlign: "center" },
  button: { marginTop: 24 },
});
