import { useMutation } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { useRef, useState } from "react";
import { AccessibilityInfo, ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useColorScheme, type TextInputInstance } from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";

import { signIn, signInErrorMessage } from "@/features/auth/auth.api";
import { colors, type } from "@/lib/theme";

export default function LoginScreen() {
  useColorScheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const passwordInput = useRef<TextInputInstance>(null);
  // On success the session changes and the router leaves this screen on its own. A failure buzzes and is read out by VoiceOver.
  const login = useMutation({
    mutationFn: () => signIn(email, password),
    onError: (error) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      AccessibilityInfo.announceForAccessibility(signInErrorMessage(error));
    },
  });

  const isFilled = email.trim() !== "" && password !== "";
  const canSubmit = isFilled && !login.isPending;
  const submit = () => canSubmit && login.mutate();

  return (
    // Follows the keyboard frame by frame: the space shrinks with it, so the centered form rises in step.
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <ScrollView
        contentContainerStyle={styles.content}
        // Fixed while everything fits; scrolls only when the remaining space is too small. No safe-area insets here
        // (there is no header, and the centered content never reaches the edges): they would make it scroll.
        alwaysBounceVertical={false}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled">
        <Image source={require("@/assets/images/arty.png")} style={styles.logo} accessibilityLabel="Arty" />
        <Text style={styles.title}>Arty’ye giriş yap</Text>

        <View style={styles.group}>
          <View style={styles.field}>
            <Text style={styles.label}>E-posta</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="ornek@sirket.com"
              placeholderTextColor={colors.placeholder}
              accessibilityLabel="E-posta"
              keyboardType="email-address"
              textContentType="username"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
              clearButtonMode="while-editing"
              enablesReturnKeyAutomatically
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
              accessibilityLabel="Şifre"
              secureTextEntry
              textContentType="password"
              autoComplete="current-password"
              enablesReturnKeyAutomatically
              returnKeyType="go"
              onSubmitEditing={submit}
            />
          </View>
        </View>

        {login.error && <Text style={styles.error}>{signInErrorMessage(login.error)}</Text>}

        {/* Gray until both fields are filled, as iOS shows filled buttons that can't be used yet; blue with a spinner while signing in. */}
        <Pressable
          style={({ pressed }) => [styles.button, !isFilled && styles.buttonDisabled, pressed && styles.pressed]}
          onPress={submit}
          disabled={!canSubmit}
          accessibilityRole="button">
          {login.isPending ? <ActivityIndicator color={colors.onTint} /> : <Text style={[styles.buttonLabel, !isFilled && styles.buttonLabelDisabled]}>Giriş Yap</Text>}
        </Pressable>

        <Text style={styles.footnote}>Hesabın yoksa yöneticin seni Arty’ye davet edebilir.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 20, paddingVertical: 40 },
  logo: { width: 104, height: 104, alignSelf: "center" },
  title: { ...type.title, color: colors.label, textAlign: "center", marginTop: 22, marginBottom: 30 },
  group: { backgroundColor: colors.cell, borderRadius: 26, overflow: "hidden" },
  field: { flexDirection: "row", alignItems: "center", minHeight: 52, paddingHorizontal: 16 },
  label: { ...type.body, color: colors.label, width: 82 },
  input: { ...type.body, flex: 1, color: colors.label, paddingVertical: 14 },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.separator, marginLeft: 16 },
  error: { ...type.footnote, color: colors.destructive, textAlign: "center", marginTop: 14 },
  button: { height: 52, borderRadius: 26, backgroundColor: colors.tint, alignItems: "center", justifyContent: "center", marginTop: 26 },
  buttonDisabled: { backgroundColor: colors.disabledFill },
  pressed: { opacity: 0.8 },
  buttonLabel: { ...type.headline, color: colors.onTint },
  buttonLabelDisabled: { color: colors.tertiaryLabel },
  footnote: { ...type.footnote, color: colors.secondaryLabel, textAlign: "center", marginTop: 20 },
});
