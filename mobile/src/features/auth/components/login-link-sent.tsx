import { Button, Host, Text as SwiftText, VStack } from "@expo/ui/swift-ui";
import { Animation, animation, buttonStyle, contentTransition, disabled, font, monospacedDigit } from "@expo/ui/swift-ui/modifiers";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View, useColorScheme } from "react-native";

import { FORM_MAX_WIDTH, colors, type } from "@/lib/theme";

// As on the web: another link can be asked for a minute after the last one.
const RESEND_SECONDS = 60;

type Props = { email: string; error?: string; onResend: () => void; onChangeEmail: () => void };

// After the login link is sent: where it went, and another link or another address.
export function LoginLinkSent({ email, error, onResend, onChangeEmail }: Props) {
  useColorScheme();
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (secondsLeft === 0) return;
    const timer = setTimeout(() => setSecondsLeft(secondsLeft - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const resend = () => {
    setSecondsLeft(RESEND_SECONDS);
    onResend();
  };
  const countdown = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`;

  return (
    <View style={styles.screen}>
      <View style={styles.content}>
        <SymbolView
          name={{ ios: "envelope.badge", android: "mark_email_unread" }}
          size={56}
          tintColor={colors.tint}
          animationSpec={{ effect: { type: "bounce" } }}
          style={styles.symbol}
        />
        <Text style={styles.title}>E-postanı kontrol et</Text>
        <Text style={styles.body}>
          <Text style={styles.email}>{email}</Text> adresine giriş bağlantısını gönderdik. Bağlantıyı bu telefonda aç.
        </Text>

        {/* One above the other and centred: a host puts its content top-leading unless told otherwise. */}
        <Host matchContents={{ vertical: true }} alignment="top" ignoreSafeArea="container" style={styles.actions}>
          <VStack spacing={14}>
            {/* The seconds roll down in place; tabular digits keep the label from shifting. */}
            <Button onPress={resend} modifiers={[buttonStyle("borderless"), disabled(secondsLeft > 0)]}>
              <SwiftText
                modifiers={[
                  font({ textStyle: "subheadline" }),
                  monospacedDigit(),
                  contentTransition("numericText", { countsDown: true }),
                  animation(Animation.smooth(), secondsLeft),
                ]}>
                {secondsLeft > 0 ? `Tekrar gönder ${countdown}` : "Tekrar gönder"}
              </SwiftText>
            </Button>
            <Button onPress={onChangeEmail} modifiers={[buttonStyle("borderless")]}>
              <SwiftText modifiers={[font({ textStyle: "subheadline" })]}>Başka e-posta kullan</SwiftText>
            </Button>
          </VStack>
        </Host>

        {error && <Text style={styles.error}>{error}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: "center", backgroundColor: colors.background },
  content: { alignSelf: "center", width: "100%", maxWidth: FORM_MAX_WIDTH, paddingHorizontal: 20 },
  symbol: { alignSelf: "center" },
  title: { ...type.title, color: colors.label, textAlign: "center", marginTop: 22 },
  body: { ...type.subheadline, color: colors.secondaryLabel, textAlign: "center", marginTop: 8, marginHorizontal: 12 },
  email: { color: colors.label, fontWeight: "600" },
  actions: { marginTop: 24 },
  error: { ...type.footnote, color: colors.destructive, textAlign: "center", marginTop: 14 },
});
