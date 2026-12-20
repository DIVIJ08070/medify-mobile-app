import { useMemo, useState } from "react";
import { Linking, Pressable, StyleSheet, TextInput, View } from "react-native";
import { router } from "expo-router";
import { ArrowDown, ArrowUp, CalendarX2, Check, ChevronsUp, Phone, Search, UserPlus, UserX, X } from "lucide-react-native";
import { StatusChip } from "@/components/status";
import { Banner, Button, Card, Empty, IconButton, Row, Skeleton, T } from "@/components/ui";
import { ApiError, endpoints, type AppointmentStatus, type DayView, type StaffAppointment } from "@/lib/api";
import { confirm } from "@/lib/confirm";
import { formatTime, todayISO } from "@/lib/format";
import { colors, fonts, radius } from "@/lib/theme";
import { sessionOf, Stat } from "./common";

export function Reception({ data, date, reload }: { data: DayView | null; date: string; reload: () => Promise<void> }) {
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isToday = date === todayISO();
  const isFuture = date > todayISO();

  const list = useMemo(() => data?.appointments ?? [], [data]);
  const waiting = useMemo(() => list.filter((a) => a.status === "REACHED").sort((a, b) => (a.queue_position ?? 999) - (b.queue_position ?? 999)), [list]);
  const stats = {
    booked: list.filter((a) => a.status !== "CANCELLED").length,
    waiting: waiting.length,
    done: list.filter((a) => a.status === "COMPLETED").length,
    missed: list.filter((a) => a.status === "NO_SHOW").length,
  };
  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return list;
    return list.filter((a) => a.patient.name.toLowerCase().includes(t) || (a.contact_phone ?? "").includes(t));
  }, [list, q]);

  const run = async (key: string, fn: () => Promise<unknown>) => {
    setBusy(key);
    setError(null);
    try {
      await fn();
      await reload();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "That didn’t work. Please try again.");
    } finally {
      setBusy(null);
    }
  };
  const setStatus = (a: StaffAppointment, s: AppointmentStatus) => run(a.id + s, () => endpoints.staff.setStatus(a.id, s));
  const move = (a: StaffAppointment, dir: "up" | "down" | "top") => data && run(a.id + dir, () => endpoints.staff.move(data.doctor.id, a.id, dir));

  if (!data) {
    return (
      <View style={{ gap: 12 }}>
        <Skeleton height={70} />
        <Skeleton height={160} />
        <Skeleton height={120} />
      </View>
    );
  }

  return (
    <View style={{ gap: 18 }}>
      <Row gap={8}>
        <Stat value={stats.booked} label="Total" bg={colors.paper} fg={colors.ink} />
        <Stat value={stats.waiting} label="Waiting" bg={colors.saffron100} fg={colors.saffron700} />
        <Stat value={stats.done} label="Seen" bg={colors.leaf50} fg={colors.leaf700} />
        <Stat value={stats.missed} label="Missed" bg={colors.crimson50} fg={colors.crimson700} />
      </Row>

      {error ? <Banner>{error}</Banner> : null}

      {isToday ? (
        <Card padded={false} style={{ overflow: "hidden" }}>
          <Row style={styles.roomHead}>
            <View style={{ flex: 1 }}>
              <T v="heading">Waiting room</T>
              <T v="caption">In the order the doctor will see them</T>
            </View>
            <View style={styles.count}>
              <T v="smallStrong" color={colors.saffron700}>
                {waiting.length}
              </T>
            </View>
          </Row>
          {waiting.length === 0 ? (
            <T v="small" style={{ padding: 18, textAlign: "center" }}>
              No one is waiting. Mark patients as arrived when they reach the desk.
            </T>
          ) : (
            waiting.map((a, i) => (
              <View key={a.id} style={[styles.waitRow, i === 0 && { backgroundColor: colors.leaf50 }]}>
                <Row gap={10}>
                  <View style={[styles.pos, i === 0 && { backgroundColor: colors.leaf500 }]}>
                    <T v="smallStrong" color={i === 0 ? "#fff" : colors.ink}>
                      {i + 1}
                    </T>
                  </View>
                  <View style={{ flex: 1 }}>
                    <T v="bodyStrong" numberOfLines={1}>
                      {a.patient.name}
                    </T>
                    <T v="caption">{i === 0 ? "Next to see the doctor" : a.walk_in ? "Walk-in" : a.start_time ? `Booked ${formatTime(a.start_time)}` : ""}</T>
                  </View>
                  {i > 1 ? <IconButton icon={ChevronsUp} label={`Move ${a.patient.name} to the front`} onPress={() => move(a, "top")} disabled={!!busy} size={36} /> : null}
                  {i > 0 ? <IconButton icon={ArrowUp} label={`Move ${a.patient.name} up`} onPress={() => move(a, "up")} disabled={!!busy} size={36} /> : null}
                  {i < waiting.length - 1 ? <IconButton icon={ArrowDown} label={`Move ${a.patient.name} down`} onPress={() => move(a, "down")} disabled={!!busy} size={36} /> : null}
                </Row>
                <Button
                  title="Seen by doctor"
                  kind={i === 0 ? "success" : "secondary"}
                  size="sm"
                  icon={Check}
                  loading={busy === a.id + "COMPLETED"}
                  disabled={!!busy}
                  onPress={() => setStatus(a, "COMPLETED")}
                />
              </View>
            ))
          )}
        </Card>
      ) : null}

      <Row gap={10}>
        <View style={{ flex: 1 }}>
          <View style={styles.search}>
            <Search color={colors.muted} size={18} />
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder="Search name or phone"
              placeholderTextColor="#9aa29d"
              accessibilityLabel="Search patients by name or phone"
              returnKeyType="search"
              style={styles.searchInput}
            />
          </View>
        </View>
        {isToday ? (
          <Button title="Walk-in" icon={UserPlus} onPress={() => router.push({ pathname: "/walk-in", params: { doctor: data.doctor.id } })} />
        ) : null}
      </Row>

      {filtered.length === 0 ? (
        <Card>
          <Empty icon={CalendarX2} title={q ? "No one matches" : "No patients on this day"} body={q ? undefined : "Bookings and walk-ins will show here."} />
        </Card>
      ) : (
        (["Morning", "Evening", "Walk-ins"] as const).map((session) => {
          const rows = filtered.filter((a) => sessionOf(a.start_time) === session);
          if (!rows.length) return null;
          return (
            <View key={session} style={{ gap: 10 }}>
              <T v="eyebrow" color={colors.muted}>
                {session} · {rows.length}
              </T>
              {rows.map((a) => (
                <PatientRow key={a.id} a={a} busy={busy} isFuture={isFuture} onStatus={setStatus} />
              ))}
            </View>
          );
        })
      )}
    </View>
  );
}

function PatientRow({
  a,
  busy,
  isFuture,
  onStatus,
}: {
  a: StaffAppointment;
  busy: string | null;
  isFuture: boolean;
  onStatus: (a: StaffAppointment, s: AppointmentStatus) => void;
}) {
  const booked = a.status === "CONFIRMED" || a.status === "PENDING";
  const faded = a.status === "COMPLETED" || a.status === "CANCELLED";
  const phone = a.contact_phone ?? a.patient.phone;

  const cancel = async () => {
    if (await confirm(`Cancel ${a.patient.name}’s visit?`, "The time will be freed for someone else.", "Cancel visit")) onStatus(a, "CANCELLED");
  };

  return (
    <View style={[styles.row, faded && { opacity: 0.6 }, a.status === "REACHED" && { borderColor: colors.saffron500 }]}>
      <Row gap={12} style={{ alignItems: "flex-start" }}>
        <View style={styles.time}>
          <T style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.ink }}>{a.start_time ? formatTime(a.start_time) : "WALK-IN"}</T>
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Row gap={6} style={{ flexWrap: "wrap" }}>
            <T v="bodyStrong">{a.patient.name}</T>
            {a.patient.age != null ? <T v="small">{a.patient.age} yrs</T> : null}
          </Row>
          <Row gap={6} style={{ flexWrap: "wrap" }}>
            <StatusChip status={a.status} staff />
            {a.status === "REACHED" && a.queue_position ? (
              <T v="caption" color={colors.saffron700} style={{ fontFamily: fonts.bodyBold }}>
                #{a.queue_position} in queue
              </T>
            ) : null}
          </Row>
          {a.reason ? <T v="small">“{a.reason}”</T> : null}
        </View>
        {phone ? <IconButton icon={Phone} label={`Call ${a.patient.name}`} onPress={() => Linking.openURL(`tel:${phone}`)} size={38} /> : null}
      </Row>

      {booked ? (
        <Row gap={8} style={{ marginTop: 12 }}>
          {!isFuture ? (
            <Button title="Arrived" kind="primary" size="sm" icon={Check} loading={busy === a.id + "REACHED"} disabled={!!busy} onPress={() => onStatus(a, "REACHED")} style={{ flex: 1 }} />
          ) : null}
          {!isFuture ? (
            <Button title="Didn’t come" kind="secondary" size="sm" icon={UserX} loading={busy === a.id + "NO_SHOW"} disabled={!!busy} onPress={() => onStatus(a, "NO_SHOW")} style={{ flex: 1 }} />
          ) : null}
          <Pressable accessibilityRole="button" accessibilityLabel={`Cancel ${a.patient.name}’s visit`} onPress={cancel} disabled={!!busy} style={styles.cancel} hitSlop={4}>
            <X color={colors.crimson700} size={18} />
          </Pressable>
        </Row>
      ) : a.status === "NO_SHOW" ? (
        <Button title="Arrived late — add to queue" kind="secondary" size="sm" loading={busy === a.id + "REACHED"} disabled={!!busy} onPress={() => onStatus(a, "REACHED")} style={{ marginTop: 12 }} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  roomHead: { padding: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  count: { minWidth: 34, height: 34, borderRadius: 17, backgroundColor: colors.saffron100, alignItems: "center", justifyContent: "center" },
  waitRow: { padding: 14, gap: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  pos: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.sand, alignItems: "center", justifyContent: "center" },
  search: { flexDirection: "row", alignItems: "center", gap: 8, height: 48, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper },
  searchInput: { flex: 1, height: 46, fontFamily: fonts.body, fontSize: 15, color: colors.ink },
  row: { backgroundColor: colors.paper, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 14 },
  time: { minWidth: 72, paddingVertical: 6, paddingHorizontal: 8, borderRadius: 10, backgroundColor: colors.sand, alignItems: "center" },
  cancel: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.crimson50, alignItems: "center", justifyContent: "center" },
});
