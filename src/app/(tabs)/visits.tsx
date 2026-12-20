import { useCallback, useEffect, useMemo, useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CalendarPlus, CalendarX2, LogIn, Navigation, Radio, Ticket, X } from "lucide-react-native";
import { StatusChip } from "@/components/status";
import { Banner, Button, Card, Empty, Row, Screen, Segmented, Skeleton, T } from "@/components/ui";
import { ApiError, endpoints, type Appointment } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { confirm } from "@/lib/confirm";
import { formatTime, parseISODate, todayISO } from "@/lib/format";
import { useQueueStream } from "@/lib/live";
import { directionsUrl, site } from "@/lib/site";
import { colors, radius } from "@/lib/theme";

const ACTIVE = ["PENDING", "CONFIRMED", "REACHED"];

export default function Visits() {
  const insets = useSafeAreaInsets();
  const { status } = useAuth();
  const [items, setItems] = useState<Appointment[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await endpoints.myAppointments());
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not load your visits.");
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (status === "authed") void load();
    }, [status, load]),
  );
  useEffect(() => {
    if (status === "guest") void Promise.resolve().then(() => setItems(null));
  }, [status]);

  const { upcoming, past } = useMemo(() => {
    const today = todayISO();
    const key = (a: Appointment) => a.slot.slot_date + a.slot.start_time;
    const list = items ?? [];
    return {
      upcoming: list.filter((a) => ACTIVE.includes(a.status) && a.slot.slot_date >= today).sort((a, b) => key(a).localeCompare(key(b))),
      past: list.filter((a) => !(ACTIVE.includes(a.status) && a.slot.slot_date >= today)).sort((a, b) => key(b).localeCompare(key(a))),
    };
  }, [items]);

  const header = (
    <View style={{ gap: 4, paddingTop: insets.top }}>
      <T v="eyebrow">Appointments</T>
      <T v="title" accessibilityRole="header">
        Your visits
      </T>
    </View>
  );

  if (status !== "authed") {
    return (
      <Screen>
        {header}
        {status === "loading" ? (
          <Skeleton height={160} />
        ) : (
          <Card>
            <Empty
              icon={LogIn}
              title="Sign in to see your visits"
              body="Your bookings, live queue position and visit history appear here."
              action={<Button title="Sign in" onPress={() => router.push("/login")} style={{ marginTop: 8, alignSelf: "stretch" }} />}
            />
          </Card>
        )}
      </Screen>
    );
  }

  const list = tab === "upcoming" ? upcoming : past;

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={async () => {
        setRefreshing(true);
        await load();
        setRefreshing(false);
      }}
    >
      {header}
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          ["upcoming", `Upcoming${upcoming.length ? ` · ${upcoming.length}` : ""}`],
          ["past", "Past"],
        ]}
      />
      {error ? <Banner>{error}</Banner> : null}
      {!items ? (
        <View style={{ gap: 12 }}>
          <Skeleton height={170} />
          <Skeleton height={170} />
        </View>
      ) : list.length === 0 ? (
        <Card>
          <Empty
            icon={tab === "upcoming" ? CalendarPlus : CalendarX2}
            title={tab === "upcoming" ? "No upcoming visits" : "No past visits yet"}
            body={tab === "upcoming" ? "Book a time with the doctor. It takes under a minute." : undefined}
            action={tab === "upcoming" ? <Button title="Book a visit" icon={CalendarPlus} onPress={() => router.push("/book")} style={{ marginTop: 8, alignSelf: "stretch" }} /> : undefined}
          />
        </Card>
      ) : (
        list.map((a) => <VisitCard key={a.id} appt={a} upcoming={tab === "upcoming"} onChanged={load} />)
      )}
      {tab === "upcoming" && upcoming.length > 0 ? <Button title="Book another visit" kind="secondary" icon={CalendarPlus} onPress={() => router.push("/book")} /> : null}
    </Screen>
  );
}

function VisitCard({ appt, upcoming, onChanged }: { appt: Appointment; upcoming: boolean; onChanged: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const d = parseISODate(appt.slot.slot_date);
  const canCancel = appt.status === "PENDING" || appt.status === "CONFIRMED";

  const cancel = async () => {
    const ok = await confirm(
      "Cancel this visit?",
      `${d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })} at ${formatTime(appt.slot.start_time)} for ${appt.patient?.name ?? "the patient"}. The time will be freed for someone else.`,
      "Cancel visit",
    );
    if (!ok) return;
    setBusy(true);
    try {
      await endpoints.cancel(appt.id);
      await onChanged();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not cancel. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card style={{ gap: 14, opacity: upcoming ? 1 : 0.92 }}>
      <Row gap={14} style={{ alignItems: "flex-start" }}>
        <View style={[styles.date, !upcoming && { backgroundColor: colors.sand }]}>
          <T v="caption" color={upcoming ? colors.crimson700 : colors.muted} style={{ textTransform: "uppercase" }}>
            {d.toLocaleDateString("en-IN", { month: "short" })}
          </T>
          <T v="title" color={upcoming ? colors.crimson700 : colors.ink} style={{ lineHeight: 30 }}>
            {d.getDate()}
          </T>
          <T v="caption" color={upcoming ? colors.crimson700 : colors.muted}>
            {d.toLocaleDateString("en-IN", { weekday: "short" })}
          </T>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Row style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
            <T v="heading">{formatTime(appt.slot.start_time)}</T>
            <StatusChip status={appt.status} />
          </Row>
          <T v="bodyStrong" numberOfLines={1}>
            {appt.patient?.name ?? "Patient"}
          </T>
          <T v="small" numberOfLines={1}>
            {appt.doctor?.name ?? site.leadDoctor.name}
            {appt.reason ? ` · “${appt.reason}”` : ""}
          </T>
        </View>
      </Row>

      {upcoming && appt.status === "REACHED" && appt.doctor?.id ? <LiveQueue doctorId={appt.doctor.id} appointmentId={appt.id} /> : null}
      {upcoming && appt.status !== "REACHED" ? (
        <Row gap={8} style={styles.note}>
          <Ticket color={colors.crimson600} size={16} />
          <T v="small" color={colors.crimson700} style={{ flex: 1 }}>
            Pay ₹{appt.price ?? site.fee} at the reception. Please arrive 10 minutes early.
          </T>
        </Row>
      ) : null}
      {error ? <Banner>{error}</Banner> : null}
      {upcoming ? (
        <Row gap={10}>
          <Button title="Directions" kind="secondary" size="sm" icon={Navigation} onPress={() => Linking.openURL(directionsUrl)} style={{ flex: 1 }} />
          {canCancel ? <Button title="Cancel" kind="danger" size="sm" icon={X} loading={busy} onPress={cancel} style={{ flex: 1 }} /> : null}
        </Row>
      ) : null}
    </Card>
  );
}

function LiveQueue({ doctorId, appointmentId }: { doctorId: string; appointmentId: string }) {
  const [position, setPosition] = useState<number | null>(null);
  const connected = useQueueStream(doctorId, (q) => {
    const i = q.findIndex((e) => e.appointmentExternalId === appointmentId);
    setPosition(i >= 0 ? i + 1 : null);
  });
  return (
    <View style={styles.live} accessibilityLiveRegion="polite">
      <Radio color={colors.leaf700} size={18} style={{ opacity: connected ? 1 : 0.5 }} />
      <View style={{ flex: 1 }}>
        {position ? (
          <T v="bodyStrong" color={colors.leaf700}>
            {position === 1 ? "You’re next — the doctor will call you soon" : `You are #${position} in the queue`}
          </T>
        ) : (
          <T v="bodyStrong" color={colors.leaf700}>
            You’re checked in
          </T>
        )}
        <T v="caption" color={colors.leaf700}>
          {connected ? "Live — updates as the queue moves" : "Connecting to the live queue…"}
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  date: { width: 64, paddingVertical: 8, borderRadius: radius.md, backgroundColor: colors.crimson50, alignItems: "center" },
  note: { backgroundColor: colors.crimson50, padding: 12, borderRadius: radius.md, alignItems: "flex-start" },
  live: { flexDirection: "row", gap: 12, alignItems: "center", backgroundColor: colors.leaf50, padding: 14, borderRadius: radius.md },
});

