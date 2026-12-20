import { useMemo, useState } from "react";
import { Linking, Platform, Pressable, StyleSheet, View } from "react-native";
import * as Haptics from "expo-haptics";
import { ArrowRight, Clock, Phone, UserRound } from "lucide-react-native";
import { Banner, Button, Card, Row, Skeleton, T } from "@/components/ui";
import { ApiError, endpoints, type AppointmentStatus, type DayView, type StaffAppointment } from "@/lib/api";
import { formatTime } from "@/lib/format";
import { colors, fonts, radius } from "@/lib/theme";
import { Stat } from "./common";

/** Big, simple screen for the doctor's cabin: who is in front of them, and one tap to call the next patient. */
export function DoctorScreen({ data, live, reload }: { data: DayView | null; live: boolean; reload: () => Promise<void> }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const list = useMemo(() => data?.appointments ?? [], [data]);
  const waiting = useMemo(() => list.filter((a) => a.status === "REACHED").sort((a, b) => (a.queue_position ?? 999) - (b.queue_position ?? 999)), [list]);
  const toArrive = list.filter((a) => a.status === "CONFIRMED" || a.status === "PENDING");
  const seen = list.filter((a) => a.status === "COMPLETED").length;
  const current = waiting[0];
  const next = waiting[1];

  const act = async (a: StaffAppointment, s: AppointmentStatus) => {
    setBusy(a.id + s);
    setError(null);
    try {
      await endpoints.staff.setStatus(a.id, s);
      if (Platform.OS !== "web") void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await reload();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "That didn’t work. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  if (!data) return <Skeleton height={320} />;

  return (
    <View style={{ gap: 18 }}>
      <Row gap={6}>
        <View style={[styles.dot, { backgroundColor: live ? colors.leaf500 : colors.muted }]} />
        <T v="caption">{live ? "Live — updates as reception checks patients in" : "Connecting…"}</T>
      </Row>
      {error ? <Banner>{error}</Banner> : null}

      <View style={styles.now} accessibilityLabel="Now seeing" accessibilityLiveRegion="polite">
        <T v="eyebrow" color="rgba(255,255,255,0.65)">
          Now seeing
        </T>
        {current ? (
          <>
            <T style={styles.name}>{current.patient.name}</T>
            <Row gap={14} style={{ flexWrap: "wrap" }}>
              {current.patient.age != null ? (
                <Row gap={5}>
                  <UserRound color="rgba(255,255,255,0.7)" size={15} />
                  <T v="small" color="rgba(255,255,255,0.8)">
                    {current.patient.age} years
                  </T>
                </Row>
              ) : null}
              <Row gap={5}>
                <Clock color="rgba(255,255,255,0.7)" size={15} />
                <T v="small" color="rgba(255,255,255,0.8)">
                  {current.walk_in ? "Walk-in" : current.start_time ? formatTime(current.start_time) : ""}
                </T>
              </Row>
              {current.contact_phone ? (
                <Pressable accessibilityRole="link" onPress={() => Linking.openURL(`tel:${current.contact_phone}`)}>
                  <Row gap={5}>
                    <Phone color="rgba(255,255,255,0.7)" size={15} />
                    <T v="small" color="rgba(255,255,255,0.8)">
                      {current.contact_phone}
                    </T>
                  </Row>
                </Pressable>
              ) : null}
            </Row>
            {current.reason ? (
              <View style={styles.reason}>
                <T v="body" color="#fff">
                  “{current.reason}”
                </T>
              </View>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={next ? `Done, call ${next.patient.name}` : "Done with this patient"}
              disabled={!!busy}
              onPress={() => act(current, "COMPLETED")}
              style={({ pressed }) => [styles.done, pressed && { opacity: 0.9 }, busy && { opacity: 0.6 }]}
            >
              <ArrowRight color={colors.ink} size={20} />
              <T style={{ fontFamily: fonts.bodyBold, fontSize: 17, color: colors.ink }} numberOfLines={1}>
                {next ? `Done — call ${next.patient.name.split(" ")[0]}` : "Done"}
              </T>
            </Pressable>
          </>
        ) : (
          <>
            <T style={[styles.name, { fontSize: 30 }]}>No one waiting</T>
            <T v="body" color="rgba(255,255,255,0.75)">
              {toArrive.length ? `${toArrive.length} booked patient${toArrive.length > 1 ? "s" : ""} still to arrive.` : "The list is clear for now."}
            </T>
          </>
        )}
      </View>

      <Row gap={8}>
        <Stat value={waiting.length} label="Waiting" bg={colors.saffron100} fg={colors.saffron700} />
        <Stat value={toArrive.length} label="To arrive" bg={colors.paper} fg={colors.ink} />
        <Stat value={seen} label="Seen" bg={colors.leaf50} fg={colors.leaf700} />
      </Row>

      {waiting.length > 1 ? (
        <Card padded={false}>
          <T v="heading" style={{ padding: 16, paddingBottom: 8 }}>
            Up next
          </T>
          {waiting.slice(1).map((a, i) => (
            <Row key={a.id} style={styles.line}>
              <View style={styles.pos}>
                <T v="smallStrong">{i + 2}</T>
              </View>
              <View style={{ flex: 1 }}>
                <T v="bodyStrong">{a.patient.name}</T>
                {a.reason ? (
                  <T v="small" numberOfLines={1}>
                    “{a.reason}”
                  </T>
                ) : null}
              </View>
              <T v="caption">{a.walk_in ? "Walk-in" : a.start_time ? formatTime(a.start_time) : ""}</T>
            </Row>
          ))}
        </Card>
      ) : null}

      {toArrive.length ? (
        <Card padded={false}>
          <T v="heading" style={{ padding: 16, paddingBottom: 8 }}>
            Still to arrive
          </T>
          {toArrive.map((a) => (
            <Row key={a.id} style={styles.line}>
              <T v="smallStrong" style={{ width: 72 }}>
                {a.start_time ? formatTime(a.start_time) : "—"}
              </T>
              <T v="body" style={{ flex: 1 }} numberOfLines={1}>
                {a.patient.name}
              </T>
            </Row>
          ))}
        </Card>
      ) : null}

      {current ? (
        <Button
          title={`${current.patient.name.split(" ")[0]} didn’t come in`}
          kind="ghost"
          size="sm"
          disabled={!!busy}
          onPress={() => act(current, "NO_SHOW")}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  dot: { width: 8, height: 8, borderRadius: 4 },
  now: { backgroundColor: colors.night, borderRadius: radius.xl, padding: 22, gap: 12, overflow: "hidden" },
  name: { fontFamily: fonts.display, fontSize: 40, lineHeight: 46, color: "#fff", letterSpacing: -0.8 },
  reason: { backgroundColor: "rgba(255,255,255,0.08)", borderRadius: radius.md, padding: 14 },
  done: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    height: 60,
    borderRadius: radius.pill,
    backgroundColor: "#fff",
    marginTop: 6,
    paddingHorizontal: 20,
  },
  line: { paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  pos: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.sand, alignItems: "center", justifyContent: "center" },
});
