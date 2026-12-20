import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FlaskConical, X } from "lucide-react-native";
import { Logo } from "@/components/brand";
import { Banner, Button, Card, Field, Row, T } from "@/components/ui";
import { ApiError, endpoints, type LoginResponse } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { googleIdToken, googleReady } from "@/lib/google";
import { photos } from "@/lib/site";
import { colors, fonts, radius, space } from "@/lib/theme";

const DEV_LOGIN = process.env.EXPO_PUBLIC_ENABLE_DEV_LOGIN === "true";

export default function Login() {
  const { expired } = useLocalSearchParams<{ expired?: string }>();
  const insets = useSafeAreaInsets();
  const { completeLogin } = useAuth();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const finish = async (what: string, run: () => Promise<LoginResponse | null>) => {
    setBusy(what);
    setError(null);
    try {
      const res = await run();
      // The person closed Google's account picker: stay here, with no error.
      if (!res) return setBusy(null);
      const { incomplete } = await completeLogin(res);
      // New accounts swap this screen for the details step; returning users go back to where they were.
      if (incomplete) router.replace("/onboarding");
      else if (router.canGoBack()) router.back();
      else router.replace("/");
    } catch (e) {
      setError(e instanceof ApiError || e instanceof Error ? e.message : "Could not sign in. Please try again.");
      setBusy(null);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.canvas }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + 24 }}>
        <View style={styles.hero}>
          <Image source={photos.reception} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel="Hospital reception" />
          <LinearGradient colors={["rgba(250,247,242,0)", "rgba(250,247,242,0.6)", colors.canvas]} locations={[0.3, 0.7, 1]} style={StyleSheet.absoluteFill} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
            style={[styles.close, { top: Platform.OS === "ios" ? 16 : insets.top + 12 }]}
            hitSlop={8}
          >
            <X color={colors.ink} size={20} />
          </Pressable>
        </View>

        <View style={styles.body}>
          <Logo size={44} />
          <View style={{ gap: 6 }}>
            <T v="display" accessibilityRole="header">
              Welcome
            </T>
            <T v="body">Sign in to book visits for you and your family, and follow your place in the queue live.</T>
          </View>

          {expired ? <Banner tone="info">Your session ended. Please sign in again.</Banner> : null}
          {error ? <Banner>{error}</Banner> : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Continue with Google"
            accessibilityState={{ disabled: !googleReady }}
            disabled={!googleReady || !!busy}
            onPress={() =>
              finish("google", async () => {
                const token = await googleIdToken();
                return token ? endpoints.googleLogin(token) : null;
              })
            }
            style={({ pressed }) => [styles.google, pressed && { backgroundColor: colors.sand }, !googleReady && { opacity: 0.55 }]}
          >
            <GoogleG />
            <T v="bodyStrong">{busy === "google" ? "Signing in…" : "Continue with Google"}</T>
          </Pressable>
          {!googleReady ? (
            <T v="caption" style={{ textAlign: "center", marginTop: -8 }}>
              Google sign-in works in the installed Android app.
            </T>
          ) : null}

          {DEV_LOGIN ? <DevLogin busy={busy === "dev"} onSubmit={(email, name) => finish("dev", () => endpoints.devLogin(email, name))} /> : null}

          <T v="caption" style={{ textAlign: "center" }}>
            We only use your name, e-mail and mobile number to manage your appointments.
          </T>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function GoogleG() {
  return (
    <View style={styles.g}>
      <T style={{ fontFamily: fonts.bodyBold, fontSize: 18, color: "#4285F4", lineHeight: 22 }}>G</T>
    </View>
  );
}

/** Test sign-in, only in development builds (EXPO_PUBLIC_ENABLE_DEV_LOGIN=true, backend "local" profile). */
function DevLogin({ busy, onSubmit }: { busy: boolean; onSubmit: (email: string, name: string) => void }) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const presets = [
    ["Patient", "patient@hridyam.test", "Asha Patel"],
    ["Admin", "owner@hridyam.test", "Owner"],
    ["Reception", "reception.test@hridyam.test", "Reena Reception"],
    ["Doctor", "doctor@medify.local", "Dr Test"],
  ] as const;
  return (
    <Card style={{ gap: 12, borderStyle: "dashed", borderColor: colors.saffron500 }}>
      <Row gap={8}>
        <FlaskConical color={colors.saffron700} size={18} />
        <T v="smallStrong" color={colors.saffron700}>
          Test sign-in (development only)
        </T>
      </Row>
      <Row gap={6} style={{ flexWrap: "wrap" }}>
        {presets.map(([label, e, n]) => (
          <Pressable
            key={label}
            accessibilityRole="button"
            onPress={() => {
              setEmail(e);
              setName(n);
            }}
            style={styles.preset}
          >
            <T v="caption" color={colors.ink}>
              {label}
            </T>
          </Pressable>
        ))}
      </Row>
      <Field label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <Field label="Name" value={name} onChangeText={setName} autoComplete="name" />
      <Button title="Sign in for testing" kind="dark" loading={busy} disabled={!email.includes("@") || !name.trim()} onPress={() => onSubmit(email.trim(), name.trim())} />
    </Card>
  );
}

const styles = StyleSheet.create({
  hero: { height: 260 },
  close: { position: "absolute", right: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.9)", alignItems: "center", justifyContent: "center" },
  body: { paddingHorizontal: space.xl, gap: space.xl, marginTop: -40, width: "100%", maxWidth: 520, alignSelf: "center" },
  google: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.line,
  },
  g: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: "#fff", borderWidth: 1, borderColor: colors.line },
  preset: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: colors.sand },
});
