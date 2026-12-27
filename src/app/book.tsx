import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Linking, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import {
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  Clock,
  LogIn,
  Navigation,
  Phone,
  Plus,
  Stethoscope,
  Ticket,
  UserRound,
} from "lucide-react-native";
import { Avatar } from "@/components/brand";
import { Banner, Button, Card, Empty, Field, PressableCard, Row, Skeleton, T } from "@/components/ui";
import { ApiError, endpoints, type Appointment, type Doctor, type Patient, type Slot } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { newId } from "@/lib/confirm";
import { formatDateLong, formatTime, parseISODate } from "@/lib/format";
import { directionsUrl, site } from "@/lib/site";
import { colors, elevation, fonts, radius, space } from "@/lib/theme";

type Step = "doctor" | "time" | "patient" | "confirm";
const STEPS: [Step, string][] = [
  ["doctor", "Doctor"],
  ["time", "Time"],
  ["patient", "Patient"],
  ["confirm", "Confirm"],
];

export default function Book() {
  const params = useLocalSearchParams<{ doctor?: string }>();
  const insets = useSafeAreaInsets();
  const [doctors, setDoctors] = useState<Doctor[] | null>(null);
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [reason, setReason] = useState("");
  const [step, setStep] = useState<Step>("doctor");
  const [error, setError] = useState<string | null>(null);
  const [booked, setBooked] = useState<Appointment | null>(null);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    endpoints
      .doctors()
      .then((list) => {
        setDoctors(list);
        const pick = list.find((d) => d.id === params.doctor) ?? (list.length === 1 ? list[0] : null);
        if (pick) {
          setDoctor(pick);
          setStep("time");
        }
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : "Could not load doctors."));
  }, [params.doctor]);

  const go = (s: Step) => {
    setStep(s);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  if (booked && slot && doctor) return <Booked appt={booked} slot={slot} doctor={doctor} patient={patient} />;

  const index = STEPS.findIndex(([k]) => k === step);
  const back: Step | null = index > 0 && !(index === 1 && doctors?.length === 1) ? STEPS[index - 1][0] : null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Stack.Screen options={{ title: "Book a visit" }} />
      <ScrollView
        ref={scroll}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: space.xl, gap: space.xl, paddingBottom: insets.bottom + 120, width: "100%", maxWidth: 720, alignSelf: "center" }}
      >
        <Progress index={index} />
        {back ? (
          <Pressable accessibilityRole="button" onPress={() => go(back)} hitSlop={10} style={styles.back}>
            <ChevronLeft color={colors.crimson600} size={18} />
            <T v="smallStrong" color={colors.crimson600}>
              Back
            </T>
          </Pressable>
        ) : null}
        {error ? <Banner>{error}</Banner> : null}

        {step === "doctor" && (
          <DoctorStep
            doctors={doctors}
            onPick={(d) => {
              setDoctor(d);
              setSlot(null);
              go("time");
            }}
          />
        )}
        {step === "time" && doctor && (
          <TimeStep
            doctor={doctor}
            selected={slot}
            onPick={(s) => {
              setError(null);
              setSlot(s);
            }}
          />
        )}
        {step === "patient" && <PatientStep selected={patient} onPick={setPatient} reason={reason} setReason={setReason} />}
        {step === "confirm" && doctor && slot && patient && (
          <ConfirmStep
            doctor={doctor}
            slot={slot}
            patient={patient}
            reason={reason}
            onEdit={go}
            onBooked={setBooked}
            onSlotGone={() => {
              setSlot(null);
              setError("Sorry, that time was just taken. Please pick another.");
              go("time");
            }}
          />
        )}
      </ScrollView>

      {(step === "time" || step === "patient") && (
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <View style={{ flex: 1 }}>
            <T v="caption">{step === "time" ? "Selected time" : "Patient"}</T>
            <T v="bodyStrong" numberOfLines={1}>
              {step === "time"
                ? slot
                  ? `${parseISODate(slot.slot_date).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}, ${formatTime(slot.start_time)}`
                  : "Pick a time"
                : (patient?.name ?? "Choose who is visiting")}
            </T>
          </View>
          <Button
            title="Continue"
            disabled={step === "time" ? !slot : !patient}
            onPress={() => go(step === "time" ? "patient" : "confirm")}
            style={{ minWidth: 140 }}
          />
        </View>
      )}
    </View>
  );
}

function Progress({ index }: { index: number }) {
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={`Step ${index + 1} of 4: ${STEPS[index][1]}`}>
      <Row gap={6}>
        {STEPS.map(([k], i) => (
          <View key={k} style={[styles.bar, { backgroundColor: i <= index ? colors.crimson600 : colors.line }]} />
        ))}
      </Row>
      <Row style={{ justifyContent: "space-between", marginTop: 8 }}>
        {STEPS.map(([k, label], i) => (
          <T key={k} v="caption" color={i === index ? colors.crimson700 : colors.muted} style={i === index ? { fontFamily: fonts.bodyBold } : undefined}>
            {label}
          </T>
        ))}
      </Row>
    </View>
  );
}

/* ---------- step 1: doctor ---------- */

function DoctorStep({ doctors, onPick }: { doctors: Doctor[] | null; onPick: (d: Doctor) => void }) {
  return (
    <View style={{ gap: 12 }}>
      <T v="title" accessibilityRole="header">
        Choose a doctor
      </T>
      {!doctors ? (
        <Skeleton height={96} />
      ) : doctors.length === 0 ? (
        <Card>
          <Empty icon={Stethoscope} title="No doctors available" body="Online booking will open soon. Please visit the reception." />
        </Card>
      ) : (
        doctors.map((d) => (
          <PressableCard key={d.id} onPress={() => onPick(d)} accessibilityLabel={`Book with ${d.name}`}>
            <Row>
              <View style={styles.docIcon}>
                <Stethoscope color={colors.crimson600} size={22} />
              </View>
              <View style={{ flex: 1 }}>
                <T v="bodyStrong">{d.name}</T>
                <T v="small">{[d.degree, d.specialization].filter(Boolean).join(" · ")}</T>
                {d.experience ? <T v="caption">{d.experience}+ years of experience</T> : null}
              </View>
            </Row>
          </PressableCard>
        ))
      )}
    </View>
  );
}

/* ---------- step 2: date & time ---------- */

function TimeStep({ doctor, selected, onPick }: { doctor: Doctor; selected: Slot | null; onPick: (s: Slot) => void }) {
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [day, setDay] = useState<string | null>(selected?.slot_date ?? null);

  useEffect(() => {
    let off = false;
    endpoints
      .slots(doctor.id)
      .then((s) => !off && setSlots(s))
      .catch((e) => !off && setError(e instanceof ApiError ? e.message : "Could not load available times."));
    return () => {
      off = true;
    };
  }, [doctor.id]);

  const byDate = useMemo(() => {
    const map = new Map<string, Slot[]>();
    for (const s of slots ?? []) map.set(s.slot_date, [...(map.get(s.slot_date) ?? []), s]);
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([d, l]) => [d, l.sort((x, y) => x.start_time.localeCompare(y.start_time))] as const);
  }, [slots]);

  const active = day ?? byDate.find(([, l]) => l.some((s) => s.available))?.[0] ?? byDate[0]?.[0] ?? null;
  const daySlots = byDate.find(([d]) => d === active)?.[1] ?? [];
  const groups = [
    ["Morning", daySlots.filter((s) => Number(s.start_time.slice(0, 2)) < 15)],
    ["Evening", daySlots.filter((s) => Number(s.start_time.slice(0, 2)) >= 15)],
  ] as const;

  return (
    <View style={{ gap: 16 }}>
      <View style={{ gap: 4 }}>
        <T v="title" accessibilityRole="header">
          Pick a time
        </T>
        <T v="small">with {doctor.name}</T>
      </View>
      {error ? <Banner>{error}</Banner> : null}
      {!slots ? (
        <Skeleton height={220} />
      ) : byDate.length === 0 ? (
        <Card>
          <Empty icon={CalendarDays} title="No times open right now" body="New OPD times are added regularly. Please check again later or visit the reception." />
        </Card>
      ) : (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingTop: 4, paddingBottom: 16 }} style={{ marginHorizontal: -space.xl, marginBottom: -12 }}>
            <View style={{ width: space.xl - 8 }} />
            {byDate.map(([d, list]) => {
              const open = list.filter((s) => s.available).length;
              const on = d === active;
              const date = parseISODate(d);
              return (
                <Pressable
                  key={d}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on, disabled: open === 0 }}
                  accessibilityLabel={`${formatDateLong(d)}, ${open ? `${open} times open` : "full"}`}
                  onPress={() => setDay(d)}
                  style={[styles.day, on && styles.dayOn, open === 0 && { opacity: 0.5 }]}
                >
                  <T v="caption" color={on ? "#fff" : colors.muted} style={{ textTransform: "uppercase" }}>
                    {date.toLocaleDateString("en-IN", { weekday: "short" })}
                  </T>
                  <T v="title" color={on ? "#fff" : colors.ink} style={{ lineHeight: 30 }}>
                    {date.getDate()}
                  </T>
                  <T v="caption" color={on ? "rgba(255,255,255,0.85)" : open ? colors.leaf700 : colors.muted}>
                    {open ? `${open} open` : "Full"}
                  </T>
                </Pressable>
              );
            })}
            <View style={{ width: space.xl - 8 }} />
          </ScrollView>

          {active ? <T v="bodyStrong">{formatDateLong(active)}</T> : null}
          {groups.map(([label, list]) =>
            list.length ? (
              <View key={label} style={{ gap: 10 }}>
                <T v="eyebrow" color={colors.muted}>
                  {label}
                </T>
                <View style={styles.grid}>
                  {list.map((s) => {
                    const left = Math.max(0, s.capacity - (s.booked_count ?? 0));
                    const on = selected?.id === s.id;
                    return (
                      <Pressable
                        key={s.id}
                        disabled={!s.available}
                        accessibilityRole="button"
                        accessibilityState={{ selected: on, disabled: !s.available }}
                        accessibilityLabel={`${formatTime(s.start_time)}, ${s.available ? `${left} places left` : "full"}`}
                        onPress={() => {
                          if (Platform.OS !== "web") void Haptics.selectionAsync();
                          onPick(s);
                        }}
                        style={({ pressed }) => [styles.slot, on && styles.slotOn, !s.available && { opacity: 0.4 }, pressed && !on && { backgroundColor: colors.sand }]}
                      >
                        <T v="bodyStrong" color={on ? "#fff" : colors.ink}>
                          {formatTime(s.start_time)}
                        </T>
                        <T v="caption" color={on ? "rgba(255,255,255,0.85)" : !s.available ? colors.muted : left <= 1 ? colors.saffron700 : colors.muted}>
                          {s.available ? (left <= 1 ? "Last place" : `${left} left`) : "Full"}
                        </T>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null,
          )}
        </>
      )}
    </View>
  );
}

/* ---------- step 3: patient ---------- */

function PatientStep({
  selected,
  onPick,
  reason,
  setReason,
}: {
  selected: Patient | null;
  onPick: (p: Patient) => void;
  reason: string;
  setReason: (r: string) => void;
}) {
  const { status, user } = useAuth();
  const [patients, setPatients] = useState<Patient[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (status !== "authed" || user?.incomplete) return;
    endpoints
      .patients()
      .then(setPatients)
      .catch((e) => setError(e instanceof ApiError ? e.message : "Could not load patients."));
  }, [status, user?.incomplete]);
  useFocusEffect(load);

  if (status !== "authed") {
    return (
      <Card>
        <Empty
          icon={LogIn}
          title="Sign in to continue"
          body="Your chosen time is kept. Sign in so the visit is saved to your account."
          action={<Button title="Sign in" onPress={() => router.push("/login")} style={{ marginTop: 8, alignSelf: "stretch" }} />}
        />
      </Card>
    );
  }
  if (user?.incomplete) {
    return (
      <Card>
        <Empty
          icon={Phone}
          title="Add your mobile number"
          body="The hospital needs a contact number before booking."
          action={<Button title="Add details" onPress={() => router.push("/onboarding")} style={{ marginTop: 8, alignSelf: "stretch" }} />}
        />
      </Card>
    );
  }

  return (
    <View style={{ gap: 14 }}>
      <T v="title" accessibilityRole="header">
        Who is visiting?
      </T>
      {error ? <Banner>{error}</Banner> : null}
      {!patients ? (
        <Skeleton height={140} />
      ) : (
        <View style={{ gap: 10 }}>
          {patients.length === 0 ? (
            <Banner tone="info">Add the patient’s details once. Next time it’s one tap.</Banner>
          ) : (
            patients.map((p) => {
              const on = selected?.id === p.id;
              return (
                <Pressable
                  key={p.id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  onPress={() => onPick(p)}
                  style={[styles.patient, on && styles.patientOn]}
                >
                  <Avatar name={p.name} size={44} bg={on ? colors.crimson600 : colors.saffron100} fg={on ? "#fff" : colors.saffron700} />
                  <View style={{ flex: 1 }}>
                    <T v="bodyStrong">{p.name}</T>
                    <T v="small">{[p.age != null ? `${p.age} yrs` : null, p.phone].filter(Boolean).join(" · ") || "Saved patient"}</T>
                  </View>
                  <View style={[styles.radio, on && { borderColor: colors.crimson600 }]}>{on ? <View style={styles.radioDot} /> : null}</View>
                </Pressable>
              );
            })
          )}
          <Button title={patients.length ? "Add someone else" : "Add patient details"} kind="secondary" icon={Plus} onPress={() => router.push("/patient")} />
        </View>
      )}
      <Field
        label="Reason for visit"
        optional
        value={reason}
        onChangeText={setReason}
        placeholder="e.g. fever for 3 days"
        maxLength={200}
        returnKeyType="done"
      />
    </View>
  );
}

/* ---------- step 4: confirm ---------- */

function ConfirmStep({
  doctor,
  slot,
  patient,
  reason,
  onEdit,
  onBooked,
  onSlotGone,
}: {
  doctor: Doctor;
  slot: Slot;
  patient: Patient;
  reason: string;
  onEdit: (s: Step) => void;
  onBooked: (a: Appointment) => void;
  onSlotGone: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const key = useRef(newId());

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const appt = await endpoints.book({ doctor_id: doctor.id, slot_id: slot.id, patient_id: patient.id, reason: reason.trim() || undefined }, key.current);
      if (Platform.OS !== "web") void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onBooked(appt);
    } catch (e) {
      key.current = newId();
      if (e instanceof ApiError && (e.status === 409 || /full|no longer|not available/i.test(e.message))) return onSlotGone();
      setError(e instanceof ApiError ? e.message : "Could not book. Please try again.");
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: 16 }}>
      <T v="title" accessibilityRole="header">
        Check and confirm
      </T>
      <Card padded={false}>
        <Summary icon={Stethoscope} label="Doctor" value={doctor.name} onEdit={undefined} />
        <Summary icon={CalendarDays} label="Date" value={formatDateLong(slot.slot_date)} onEdit={() => onEdit("time")} />
        <Summary icon={Clock} label="Time" value={`${formatTime(slot.start_time)} – ${formatTime(slot.end_time)}`} onEdit={() => onEdit("time")} />
        <Summary icon={UserRound} label="Patient" value={patient.name} onEdit={() => onEdit("patient")} last={!reason.trim()} />
        {reason.trim() ? <Summary icon={CalendarCheck} label="Reason" value={reason.trim()} onEdit={() => onEdit("patient")} last /> : null}
      </Card>
      <Row gap={10} style={styles.pay}>
        <Ticket color={colors.crimson600} size={20} />
        <View style={{ flex: 1 }}>
          <T v="bodyStrong" color={colors.crimson900}>
            Consultation fee ₹{site.fee}
          </T>
          <T v="small" color={colors.crimson700}>
            No payment now — pay at the reception when you arrive.
          </T>
        </View>
      </Row>
      {error ? <Banner>{error}</Banner> : null}
      <Button title="Confirm appointment" size="lg" icon={CalendarCheck} loading={busy} onPress={submit} />
    </View>
  );
}

function Summary({ icon: Icon, label, value, onEdit, last }: { icon: typeof Clock; label: string; value: string; onEdit?: () => void; last?: boolean }) {
  return (
    <Row style={[{ padding: space.lg }, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line }]}>
      <Icon color={colors.muted} size={18} />
      <View style={{ flex: 1 }}>
        <T v="caption">{label}</T>
        <T v="bodyStrong">{value}</T>
      </View>
      {onEdit ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Change ${label.toLowerCase()}`} onPress={onEdit} hitSlop={10}>
          <T v="smallStrong" color={colors.crimson600}>
            Change
          </T>
        </Pressable>
      ) : null}
    </Row>
  );
}

/* ---------- done ---------- */

function Booked({ appt, slot, doctor, patient }: { appt: Appointment; slot: Slot; doctor: Doctor; patient: Patient | null }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ padding: space.xl, gap: space.xl, paddingBottom: insets.bottom + 32, width: "100%", maxWidth: 720, alignSelf: "center" }}
    >
      <Stack.Screen options={{ title: "Booked", headerBackVisible: false, gestureEnabled: false }} />
      <View style={{ alignItems: "center", gap: 10, paddingTop: 12 }}>
        <View style={styles.tick}>
          <CheckCircle2 color={colors.leaf500} size={44} />
        </View>
        <T v="title" style={{ textAlign: "center" }} accessibilityRole="header">
          You’re booked
        </T>
        <T v="body" style={{ textAlign: "center" }}>
          {patient?.name ?? "The patient"} is booked with {doctor.name}.
        </T>
      </View>
      <Card style={{ gap: 12 }}>
        <Row>
          <CalendarDays color={colors.crimson600} size={20} />
          <T v="bodyStrong">{formatDateLong(slot.slot_date)}</T>
        </Row>
        <Row>
          <Clock color={colors.crimson600} size={20} />
          <T v="bodyStrong">
            {formatTime(slot.start_time)} – {formatTime(slot.end_time)}
          </T>
        </Row>
        <Row style={{ alignItems: "flex-start" }}>
          <Ticket color={colors.crimson600} size={20} />
          <T v="body" style={{ flex: 1 }}>
            Pay ₹{appt.price ?? site.fee} at the reception. Please arrive 10 minutes early.
          </T>
        </Row>
      </Card>
      <Button title="See my visits" size="lg" onPress={() => router.replace("/visits")} />
      <Button title="Directions to the hospital" kind="secondary" icon={Navigation} onPress={() => Linking.openURL(directionsUrl)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bar: { flex: 1, height: 4, borderRadius: 2 },
  back: { flexDirection: "row", alignItems: "center", gap: 2, alignSelf: "flex-start", marginBottom: -8 },
  docIcon: { width: 52, height: 52, borderRadius: 16, borderCurve: "continuous", backgroundColor: colors.crimson50, alignItems: "center", justifyContent: "center" },
  day: { width: 72, paddingVertical: 12, borderRadius: 20, borderCurve: "continuous", alignItems: "center", backgroundColor: colors.paper, borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(22,33,29,0.08)", ...elevation.card },
  dayOn: { backgroundColor: colors.crimson600, borderColor: colors.crimson600, ...elevation.glow },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  slot: {
    width: "31%",
    flexGrow: 1,
    maxWidth: "32%",
    minHeight: 60,
    paddingVertical: 10,
    borderRadius: 16,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.paper,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(22,33,29,0.08)",
    ...elevation.card,
  },
  slotOn: { backgroundColor: colors.crimson600, borderColor: colors.crimson600, ...elevation.glow },
  patient: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 20, borderCurve: "continuous", backgroundColor: colors.paper, borderWidth: 1.5, borderColor: "transparent", ...elevation.card },
  patientOn: { borderColor: colors.crimson600, backgroundColor: colors.crimson50 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.line, alignItems: "center", justifyContent: "center" },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.crimson600 },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: space.xl,
    paddingTop: 12,
    backgroundColor: colors.paper,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    boxShadow: "0px -10px 30px -12px rgba(22,33,29,0.18)",
  },
  pay: { backgroundColor: colors.crimson50, padding: 14, borderRadius: radius.md, alignItems: "flex-start" },
  tick: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.leaf50, alignItems: "center", justifyContent: "center" },
});
