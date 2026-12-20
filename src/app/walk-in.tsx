import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Check, UserPlus } from "lucide-react-native";
import { Banner, Button, Field, Row, Screen, T } from "@/components/ui";
import { ApiError, endpoints } from "@/lib/api";
import { validPhone } from "@/lib/format";
import { colors, radius } from "@/lib/theme";

/** Front desk: register a patient who walked in without a booking. */
export default function WalkIn() {
  const { doctor } = useLocalSearchParams<{ doctor?: string }>();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("");
  const [reason, setReason] = useState("");
  const [here, setHere] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!doctor) return setError("Open this from the Reception screen.");
    if (name.trim().length < 2) return setError("Enter the patient’s name.");
    if (phone && !validPhone(phone)) return setError("Enter a valid 10-digit mobile number, or leave it empty.");
    const a = age ? Number(age) : undefined;
    if (a !== undefined && (a < 0 || a > 120)) return setError("Age should be between 0 and 120.");
    setBusy(true);
    setError(null);
    try {
      await endpoints.staff.walkIn({ doctor_id: doctor, name: name.trim(), phone: phone || undefined, age: a, reason: reason.trim() || undefined, check_in: here });
      router.back();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not add the patient.");
      setBusy(false);
    }
  };

  return (
    <Screen>
      <T v="small">For patients at the desk without a booking. A returning patient with the same name and phone is matched automatically.</T>
      {error ? <Banner>{error}</Banner> : null}
      <Field label="Patient name" value={name} onChangeText={setName} autoCapitalize="words" autoFocus />
      <Row gap={12} style={{ alignItems: "flex-start" }}>
        <View style={{ flex: 2 }}>
          <Field label="Phone" optional value={phone} onChangeText={(t) => setPhone(t.replace(/\D/g, "").slice(0, 10))} keyboardType="phone-pad" />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Age" optional value={age} onChangeText={(t) => setAge(t.replace(/\D/g, "").slice(0, 3))} keyboardType="number-pad" />
        </View>
      </Row>
      <Field label="Reason" optional value={reason} onChangeText={setReason} placeholder="e.g. BP check" />
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: here }} onPress={() => setHere((v) => !v)} style={styles.check}>
        <View style={[styles.box, here && { backgroundColor: colors.crimson600, borderColor: colors.crimson600 }]}>{here ? <Check color="#fff" size={16} strokeWidth={3} /> : null}</View>
        <View style={{ flex: 1 }}>
          <T v="bodyStrong">Patient is here now</T>
          <T v="caption">Adds them to the waiting room straight away</T>
        </View>
      </Pressable>
      <Button title="Add patient" icon={UserPlus} size="lg" loading={busy} onPress={submit} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  check: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: radius.md, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line },
  box: { width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: colors.line, alignItems: "center", justifyContent: "center" },
});
