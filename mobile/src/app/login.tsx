import { Button, Host, ProgressView, Text as SwiftText } from "@expo/ui/swift-ui";
import { buttonStyle, controlSize, disabled, frame } from "@expo/ui/swift-ui/modifiers";
import { useMutation } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, LayoutAnimation, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useColorScheme, type TextInputInstance } from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useReducedMotion } from "react-native-reanimated";

import { loginLinkErrorMessage, sendLoginLink, signIn, signInErrorMessage } from "@/features/auth/auth.api";
import { LoginLinkSent } from "@/features/auth/components/login-link-sent";
import { useLoginLink } from "@/features/auth/login-link";
import { FORM_MAX_WIDTH, colors, type } from "@/lib/theme";
import { ContentUnavailable } from "@/ui/content-unavailable";
import { WavingIcon } from "@/ui/launch-icon";
import { LaunchLogo, LaunchReveal } from "@/ui/launch-screen";

// The password row fades in and out of its group while the form around it settles on a spring.
const PASSWORD_ROW = {
  duration: 350,
  create: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
  update: { type: LayoutAnimation.Types.spring, springDamping: 0.9 },
  delete: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
};

const buzz = (feedback: Haptics.NotificationFeedbackType, announcement: string) => {
  Haptics.notificationAsync(feedback);
  AccessibilityInfo.announceForAccessibility(announcement);
};

// Signs in with a link sent by email, or with a password for those who want it. On success the session changes and
// the router leaves this screen on its own.
export default function LoginScreen() {
  useColorScheme();
  const reduceMotion = useReducedMotion();
  const loginLink = useLoginLink();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [usesPassword, setUsesPassword] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const passwordInput = useRef<TextInputInstance>(null);

  // A failure buzzes and is read out by VoiceOver; a sent link taps once.
  const login = useMutation({
    mutationFn: () => signIn(email, password),
    onError: (error) => buzz(Haptics.NotificationFeedbackType.Error, signInErrorMessage(error)),
  });
  const sendLink = useMutation({
    mutationFn: sendLoginLink,
    onSuccess: (_, address) => {
      setSentTo(address);
      buzz(Haptics.NotificationFeedbackType.Success, "Giriş bağlantısı gönderildi.");
    },
    onError: (error) => buzz(Haptics.NotificationFeedbackType.Error, loginLinkErrorMessage(error)),
  });

  useEffect(() => {
    if (loginLink.status === "failed") buzz(Haptics.NotificationFeedbackType.Error, "Bağlantı geçersiz.");
  }, [loginLink.status]);

  const request = usesPassword ? login : sendLink;
  const isFilled = email.trim() !== "" && (!usesPassword || password !== "");
  const canSubmit = isFilled && !request.isPending;
  const submit = () => {
    if (!canSubmit) return;
    if (usesPassword) login.mutate();
    else sendLink.mutate(email.trim());
  };

  // Back to the link clears the password; to the password, the cursor goes to it once the email is filled in.
  const togglePassword = () => {
    if (!reduceMotion) LayoutAnimation.configureNext(PASSWORD_ROW);
    login.reset();
    sendLink.reset();
    if (usesPassword) setPassword("");
    setUsesPassword(!usesPassword);
  };

  const changeEmail = () => {
    sendLink.reset();
    setSentTo(null);
  };

  // Opened from the email: the icon waves where the launch screen draws it until the link becomes a session.
  if (loginLink.status === "verifying")
    return (
      <View style={[styles.screen, styles.centered]} accessible accessibilityRole="progressbar" accessibilityLabel="Giriş yapılıyor">
        <WavingIcon />
      </View>
    );

  if (loginLink.status === "failed")
    return (
      <View style={[styles.screen, styles.centered]}>
        <ContentUnavailable
          symbol={{ ios: "exclamationmark.triangle", android: "warning" }}
          title="Bağlantı Geçersiz"
          description="Bu bağlantının süresi dolmuş ya da başka bir cihazdan istenmiş. Bu telefondan yeni bir bağlantı iste."
          action={{ label: "Yeni Bağlantı İste", onPress: loginLink.dismiss }}
        />
      </View>
    );

  if (sentTo)
    return (
      <LoginLinkSent
        email={sentTo}
        error={sendLink.error ? loginLinkErrorMessage(sendLink.error) : undefined}
        onResend={() => sendLink.mutate(sentTo)}
        onChangeEmail={changeEmail}
      />
    );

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
        <LaunchLogo style={styles.logo} />
        <LaunchReveal>
          <Text style={styles.title}>Arty’ye giriş yap</Text>
          <Text style={styles.subtitle}>{usesPassword ? "E-posta adresin ve şifrenle devam et." : "E-postana bir giriş bağlantısı göndereceğiz."}</Text>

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
                returnKeyType={usesPassword ? "next" : "send"}
                onSubmitEditing={() => (usesPassword ? passwordInput.current?.focus() : submit())}
                submitBehavior="submit"
              />
            </View>
            {usesPassword && (
              <>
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
                    autoFocus={email.trim() !== ""}
                    secureTextEntry
                    textContentType="password"
                    autoComplete="current-password"
                    enablesReturnKeyAutomatically
                    returnKeyType="go"
                    onSubmitEditing={submit}
                  />
                </View>
              </>
            )}
          </View>

          {request.error && <Text style={styles.error}>{usesPassword ? signInErrorMessage(request.error) : loginLinkErrorMessage(request.error)}</Text>}

          {/* Dimmed by the system until the form is filled in; the spinner takes the label's place while it works. As
              wide as the form, which already keeps clear of the screen's edges: SwiftUI mustn't keep clear of them again
              (an iPhone Duo's side inset would make the button that much narrower). */}
          <Host matchContents={{ vertical: true }} ignoreSafeArea="container" style={styles.button}>
            <Button onPress={submit} modifiers={[buttonStyle("glassProminent"), controlSize("large"), disabled(!canSubmit)]}>
              {request.isPending ? (
                // Regular size, the height of the label it replaces; it would take the button's large size otherwise.
                <ProgressView modifiers={[controlSize("regular"), frame({ maxWidth: Infinity })]} />
              ) : (
                <SwiftText modifiers={[frame({ maxWidth: Infinity })]}>{usesPassword ? "Giriş Yap" : "Giriş Bağlantısı Gönder"}</SwiftText>
              )}
            </Button>
          </Host>

          <Pressable style={({ pressed }) => [styles.toggle, pressed && styles.pressed]} onPress={togglePassword} disabled={request.isPending} accessibilityRole="button">
            <Text style={styles.toggleLabel}>{usesPassword ? "Giriş Bağlantısıyla Devam Et" : "Şifre ile Giriş Yap"}</Text>
          </Pressable>
        </LaunchReveal>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  centered: { alignItems: "center", justifyContent: "center" },
  content: { flexGrow: 1, justifyContent: "center", alignSelf: "center", width: "100%", maxWidth: FORM_MAX_WIDTH, paddingHorizontal: 20, paddingVertical: 40 },
  logo: { width: 104, height: 104, alignSelf: "center" },
  title: { ...type.title, color: colors.label, textAlign: "center", marginTop: 22 },
  subtitle: { ...type.subheadline, color: colors.secondaryLabel, textAlign: "center", marginTop: 8, marginBottom: 28 },
  group: { backgroundColor: colors.cell, borderRadius: 26, overflow: "hidden" },
  field: { flexDirection: "row", alignItems: "center", minHeight: 52, paddingHorizontal: 16 },
  label: { ...type.body, color: colors.label, width: 82 },
  input: { ...type.body, flex: 1, color: colors.label, paddingVertical: 14 },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.separator, marginLeft: 16 },
  error: { ...type.footnote, color: colors.destructive, textAlign: "center", marginTop: 14 },
  button: { marginTop: 24 },
  toggle: { alignSelf: "center", padding: 12, marginTop: 6 },
  pressed: { opacity: 0.4 },
  toggleLabel: { ...type.body, color: colors.tint },
});
