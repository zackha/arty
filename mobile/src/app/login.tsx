import { useMutation } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useRef, useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useColorScheme, type TextInputInstance } from "react-native";

import { signIn, signInErrorMessage } from "@/features/auth/auth.api";
import { env } from "@/lib/env";
import { colors, type } from "@/lib/theme";

export default function LoginScreen() {
  useColorScheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const passwordInput = useRef<TextInputInstance>(null);
  // On success the session changes and the router leaves this screen on its own.
  const login = useMutation({ mutationFn: () => signIn(email, password) });

  const canSubmit = email.trim() !== "" && password !== "" && !login.isPending;
  const submit = () => canSubmit && login.mutate();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled">
      <Image source={require("@/assets/images/arty.png")} style={styles.logo} accessibilityLabel="Arty" />
      <Text style={styles.title}>Arty&apos;ye giriş yap</Text>
      <Text style={styles.subtitle}>Ekibinin talepleri cebinde.</Text>

      <View style={styles.group}>
        <View style={styles.field}>
          <Text style={styles.label}>E-posta</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="ornek@sirket.com"
            placeholderTextColor={colors.placeholder}
            keyboardType="email-address"
            textContentType="username"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
            onSubmitEditing={() => passwordInput.current?.focus()}
            submitBehavior="submit"
          />
        </View>
        <View style={styles.separator} />
        <View style={styles.field}>
          <Text style={styles.label}>Şifre</Text>
          <TextInput
            ref={passwordInput}
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder="Gerekli"
            placeholderTextColor={colors.placeholder}
            secureTextEntry
            textContentType="password"
            autoComplete="current-password"
            returnKeyType="go"
            onSubmitEditing={submit}
          />
        </View>
      </View>

      {login.error && <Text style={styles.error}>{signInErrorMessage(login.error)}</Text>}

      <Pressable
        style={({ pressed }) => [styles.button, !canSubmit && styles.disabled, pressed && styles.pressed]}
        onPress={submit}
        disabled={!canSubmit}
        accessibilityRole="button">
        {login.isPending ? <ActivityIndicator color={colors.onTint} /> : <Text style={styles.buttonLabel}>Giriş Yap</Text>}
      </Pressable>

      <Pressable style={styles.link} onPress={() => Linking.openURL(`${env.apiUrl}/login`)} accessibilityRole="link">
        <Text style={styles.linkLabel}>Şifremi Unuttum</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 20, paddingVertical: 40 },
  logo: { width: 104, height: 104, alignSelf: "center" },
  title: { ...type.title, color: colors.label, textAlign: "center", marginTop: 22 },
  subtitle: { ...type.body, color: colors.secondaryLabel, textAlign: "center", marginTop: 6, marginBottom: 30 },
  group: { backgroundColor: colors.cell, borderRadius: 26, overflow: "hidden" },
  field: { flexDirection: "row", alignItems: "center", minHeight: 52, paddingHorizontal: 16 },
  label: { ...type.body, color: colors.label, width: 82 },
  input: { ...type.body, flex: 1, color: colors.label, paddingVertical: 14 },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.separator, marginLeft: 16 },
  error: { ...type.footnote, color: colors.destructive, textAlign: "center", marginTop: 14 },
  button: { height: 52, borderRadius: 26, backgroundColor: colors.tint, alignItems: "center", justifyContent: "center", marginTop: 26 },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.8 },
  buttonLabel: { ...type.headline, color: colors.onTint },
  link: { alignSelf: "center", padding: 12, marginTop: 8 },
  linkLabel: { ...type.body, color: colors.tint },
});
