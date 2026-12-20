import { useState } from "react";
import { router } from "expo-router";
import { Banner, Button, Field, Screen, T } from "@/components/ui";
import { ApiError, endpoints } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { dobToISO, isoToDMY, maskDOB, validPhone } from "@/lib/format";
import { View } from "react-native";

export default function Onboarding() {
  const { user, refresh, logout } = useAuth();
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!validPhone(phone)) return setError("Enter a valid 10-digit Indian mobile number.");
    const iso = dobToISO(dob);
    if (!iso) return setError("Enter your date of birth as DD/MM/YYYY.");
    setBusy(true);
    setError(null);
    try {
      await endpoints.completeProfile(isoToDMY(iso), phone);
      await refresh();
      if (router.canGoBack()) router.back();
      else router.replace("/");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not save your details.");
      setBusy(false);
    }
  };

  return (
    <Screen>
      <View style={{ gap: 6 }}>
        <T v="eyebrow">One last step</T>
        <T v="title" accessibilityRole="header">
          Hi {user?.name?.split(" ")[0] ?? "there"}, confirm your details
        </T>
        <T v="body">The hospital uses your mobile number to reach you about appointments.</T>
      </View>
      {error ? <Banner>{error}</Banner> : null}
      <Field
        label="Mobile number"
        value={phone}
        onChangeText={(t) => setPhone(t.replace(/\D/g, "").slice(0, 10))}
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
        autoComplete="tel"
        placeholder="10-digit mobile number"
        hint="Indian mobile number, without +91"
      />
      <Field
        label="Date of birth"
        value={dob}
        onChangeText={(t) => setDob(maskDOB(t))}
        keyboardType="number-pad"
        placeholder="DD/MM/YYYY"
        autoComplete="birthdate-full"
      />
      <Button title="Save and continue" size="lg" loading={busy} onPress={submit} />
      <Button
        title="Sign out instead"
        kind="ghost"
        onPress={async () => {
          await logout();
          if (router.canGoBack()) router.back();
          else router.replace("/");
        }}
      />
    </Screen>
  );
}
