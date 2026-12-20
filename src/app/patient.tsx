import { useEffect, useState } from "react";
import { View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { Trash2 } from "lucide-react-native";
import { Banner, Button, Field, Row, Screen, Skeleton, T } from "@/components/ui";
import { ApiError, endpoints, type Patient, type PatientInput } from "@/lib/api";
import { confirm } from "@/lib/confirm";
import { ageFromISO, dobToISO, isoToDMY, isoToDOB, maskDOB, validPhone } from "@/lib/format";

/** Add or edit a family member (saved patient). */
export default function PatientScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [initial, setInitial] = useState<Patient | null | undefined>(id ? undefined : null);
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);

  useEffect(() => {
    if (!id) return;
    endpoints
      .patients()
      .then((list) => {
        const p = list.find((x) => x.id === id) ?? null;
        setInitial(p);
        if (p) {
          setName(p.name);
          setDob(isoToDOB(p.dob));
          setPhone(p.phone ?? "");
          setAddress(p.address ?? "");
          setHeight(p.height != null ? String(p.height) : "");
          setWeight(p.weight != null ? String(p.weight) : "");
        }
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : "Could not load."));
  }, [id]);

  const save = async () => {
    if (name.trim().length < 2) return setError("Enter the patient’s full name.");
    const iso = dob ? dobToISO(dob) : null;
    if (dob && !iso) return setError("Enter the date of birth as DD/MM/YYYY, or leave it empty.");
    if (phone && !validPhone(phone)) return setError("Enter a valid 10-digit mobile number, or leave it empty.");
    const h = height ? Number(height) : null;
    const w = weight ? Number(weight) : null;
    if (h !== null && (h < 30 || h > 250)) return setError("Height should be between 30 and 250 cm.");
    if (w !== null && (w < 1 || w > 300)) return setError("Weight should be between 1 and 300 kg.");
    const body: PatientInput = {
      name: name.trim(),
      dob: iso ? isoToDMY(iso) : null,
      age: ageFromISO(iso) ?? initial?.age ?? null,
      phone_number: phone || null,
      address: address.trim() || null,
      height: h,
      weight: w,
    };
    setBusy("save");
    setError(null);
    try {
      if (initial) await endpoints.updatePatient(initial.id, body);
      else await endpoints.createPatient(body);
      router.back();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not save. Please try again.");
      setBusy(null);
    }
  };

  const remove = async () => {
    if (!initial) return;
    if (!(await confirm(`Remove ${initial.name}?`, "Past visits stay in the hospital’s records.", "Remove"))) return;
    setBusy("delete");
    try {
      await endpoints.deletePatient(initial.id);
      router.back();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not remove.");
      setBusy(null);
    }
  };

  if (initial === undefined) {
    return (
      <Screen>
        <Skeleton height={300} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: initial ? "Edit details" : "Add family member" }} />
      <T v="small">Saved to your account, so next time booking is one tap.</T>
      {error ? <Banner>{error}</Banner> : null}
      <Field label="Full name" value={name} onChangeText={setName} autoComplete="name" autoCapitalize="words" placeholder="As on ID" />
      <Field label="Date of birth" optional value={dob} onChangeText={(t) => setDob(maskDOB(t))} keyboardType="number-pad" placeholder="DD/MM/YYYY" />
      <Field
        label="Mobile number"
        optional
        value={phone}
        onChangeText={(t) => setPhone(t.replace(/\D/g, "").slice(0, 10))}
        keyboardType="phone-pad"
        placeholder="10-digit mobile number"
      />
      <Field label="Address" optional value={address} onChangeText={setAddress} placeholder="Area, city" />
      <Row gap={12}>
        <View style={{ flex: 1 }}>
          <Field label="Height (cm)" optional value={height} onChangeText={(t) => setHeight(t.replace(/\D/g, "").slice(0, 3))} keyboardType="number-pad" />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Weight (kg)" optional value={weight} onChangeText={(t) => setWeight(t.replace(/\D/g, "").slice(0, 3))} keyboardType="number-pad" />
        </View>
      </Row>
      <Button title={initial ? "Save changes" : "Save"} size="lg" loading={busy === "save"} disabled={!!busy} onPress={save} />
      {initial ? <Button title="Remove from my account" kind="danger" icon={Trash2} loading={busy === "delete"} disabled={!!busy} onPress={remove} /> : null}
    </Screen>
  );
}
