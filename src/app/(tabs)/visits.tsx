import { useCallback, useEffect, useMemo, useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CalendarPlus, CalendarX2, LogIn, Navigation, Radio, Ticket, X } from "lucide-react-native";
import { StatusChip } from "@/components/status";
import { PulseDot, Reveal } from "@/components/motion";
import { Banner, Button, Card, Empty, PageTitle, Row, Screen, Segmented, Skeleton, T } from "@/components/ui";
import { ApiError, endpoints, type Appointment } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { confirm } from "@/lib/confirm";
import { formatTime, parseISODate, todayISO } from "@/lib/format";
import { useQueueStream } from "@/lib/live";
import { directionsUrl, site } from "@/lib/site";
import { colors, elevation, fonts, radius, space } from "@/lib/theme";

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
    <View style={{ paddingTop: insets.top + 8 }}>
      <PageTitle eyebrow="Appointments" title="Your visits" />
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
        list.map((a, i) => (
          <Reveal key={a.id} index={i}>
            <VisitCard appt={a} upcoming={tab === "upcoming"} onChanged={load} />
          </Reveal>
        ))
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

  const live = upcoming && appt.status === "REACHED" && appt.doctor?.id;
  return (
    <View style={[styles.ticket, !upcoming && { opacity: 0.9 }]}>
      {/* Top: date and time */}
      <View style={[styles.top, !upcoming && { backgroundColor: colors.sand }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <T v="caption" color={upcoming ? "rgba(255,255,255,0.8)" : colors.muted} style={styles.topLabel}>
            {d.toLocaleDateString("en-IN", { weekday: "long" })}
          </T>
          <T style={[styles.topDate, !upcoming && { color: colors.ink }]}>
            {d.toLocaleDateString("en-IN", { day: "numeric", month: "long" })}
          </T>
        </View>
        <View style={{ alignItems: "flex-end", gap: 6 }}>
          <T style={[styles.topTime, !upcoming && { color: colors.ink }]}>{formatTime(appt.slot.start_time)}</T>
          <StatusChip status={appt.status} />
        </View>
      </View>

      {/* Perforation */}
      <View style={styles.perf}>
        <View style={[styles.notch, { left: -12 }]} />
        <View style={styles.dash} />
        <View style={[styles.notch, { right: -12 }]} />
      </View>

      {/* Bottom: who, and what to do */}
      <View style={{ padding: space.lg, paddingTop: 6, gap: 14 }}>
        <Row gap={12}>
          <View style={{ flex: 1, gap: 2 }}>
            <T v="caption" style={styles.label}>
              Patient
            </T>
            <T v="bodyStrong" numberOfLines={1}>
              {appt.patient?.name ?? "Patient"}
            </T>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <T v="caption" style={styles.label}>
              Doctor
            </T>
            <T v="bodyStrong" numberOfLines={1}>
              {appt.doctor?.name ?? site.leadDoctor.name}
            </T>
          </View>
        </Row>
        {appt.reason ? (
          <T v="small" numberOfLines={2}>
            “{appt.reason}”
          </T>
        ) : null}

        {live ? <LiveQueue doctorId={appt.doctor!.id} appointmentId={appt.id} /> : null}
        {upcoming && !live ? (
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
      </View>
    </View>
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
      <View style={styles.queueNum}>
        {position ? (
          <>
            <T v="caption" color={colors.leaf700} style={{ fontFamily: fonts.bodyBold }}>
              No.
            </T>
            <T style={{ fontFamily: fonts.display, fontSize: 30, lineHeight: 34, color: colors.leaf700 }}>{position}</T>
          </>
        ) : (
          <Radio color={colors.leaf700} size={24} />
        )}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <T v="bodyStrong" color={colors.leaf700}>
          {position === 1 ? "You're next. The doctor will call you soon" : position ? `${position - 1} ${position - 1 === 1 ? "person" : "people"} ahead of you` : "You're checked in"}
        </T>
        <Row gap={6}>
          <PulseDot active={connected} />
          <T v="caption" color={colors.leaf700}>
            {connected ? "Live. Updates as the queue moves" : "Connecting to the live queue…"}
          </T>
        </Row>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ticket: { backgroundColor: colors.paper, borderRadius: 24, borderCurve: "continuous", overflow: "hidden", ...elevation.card },
  top: { flexDirection: "row", alignItems: "flex-end", gap: 12, padding: space.lg, paddingBottom: 18, backgroundColor: colors.crimson600 },
  topLabel: { fontFamily: fonts.bodyBold, textTransform: "uppercase", letterSpacing: 1 },
  topDate: { fontFamily: fonts.display, fontSize: 24, lineHeight: 28, color: "#fff" },
  topTime: { fontFamily: fonts.display, fontSize: 28, lineHeight: 32, color: "#fff", letterSpacing: -0.5 },
  perf: { height: 24, justifyContent: "center" },
  notch: { position: "absolute", top: 0, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.canvas },
  dash: { marginHorizontal: 18, borderTopWidth: 2, borderColor: colors.line, borderStyle: "dashed" },
  label: { fontFamily: fonts.bodyBold, textTransform: "uppercase", letterSpacing: 0.8 },
  note: { backgroundColor: colors.crimson50, padding: 12, borderRadius: radius.md, alignItems: "flex-start" },
  live: { flexDirection: "row", gap: 14, alignItems: "center", backgroundColor: colors.leaf50, padding: 12, borderRadius: 18, borderWidth: 1, borderColor: colors.leaf100 },
  queueNum: { width: 64, height: 64, borderRadius: 18, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
});
