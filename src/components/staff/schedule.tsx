import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Switch, View } from "react-native";
import { CalendarOff, Lock, Minus, Plus, Unlock } from "lucide-react-native";
import { Banner, Button, Card, Empty, IconButton, Row, Skeleton, T } from "@/components/ui";
import { ApiError, endpoints, type ScheduleSlot } from "@/lib/api";
import { confirm } from "@/lib/confirm";
import { addDaysISO, formatDateLong, formatTime, parseISODate, todayISO } from "@/lib/format";
import { colors, radius, space } from "@/lib/theme";

/** OPD times for the next two weeks. Admins can close days or single times and change places per time. */
export function Schedule({ doctorId, canEdit }: { doctorId?: string; canEdit: boolean }) {
  const [slots, setSlots] = useState<ScheduleSlot[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picked, setDay] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [resolvedDoctor, setResolvedDoctor] = useState<string | undefined>(doctorId);

  const load = useCallback(async () => {
    try {
      const r = await endpoints.staff.schedule(doctorId, todayISO(), 14);
      setSlots(r.slots);
      setResolvedDoctor(r.doctor.id);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not load the schedule.");
    }
  }, [doctorId]);
  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => addDaysISO(todayISO(), i)), []);
  const byDay = useMemo(() => {
    const m = new Map<string, ScheduleSlot[]>();
    for (const s of slots ?? []) m.set(s.slot_date, [...(m.get(s.slot_date) ?? []), s]);
    for (const l of m.values()) l.sort((a, b) => a.start_time.localeCompare(b.start_time));
    return m;
  }, [slots]);
  // Open on the first day that has OPD times (today is often a Sunday or holiday).
  const day = picked ?? days.find((d) => byDay.has(d)) ?? days[0];
  const list = byDay.get(day) ?? [];
  const openCount = list.filter((s) => s.open).length;
  const booked = list.reduce((n, s) => n + s.booked_count, 0);

  const run = async (key: string, fn: () => Promise<unknown>) => {
    setBusy(key);
    setError(null);
    try {
      await fn();
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "That didn’t work. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  const toggleDay = async () => {
    if (!resolvedDoctor) return;
    const closing = openCount > 0;
    if (closing && booked > 0) {
      const ok = await confirm(
        "Close this day?",
        `${booked} patient${booked > 1 ? "s are" : " is"} already booked. Their bookings stay; please call them. New bookings will stop.`,
        "Close day",
      );
      if (!ok) return;
    }
    await run("day", () => endpoints.staff.setDay(resolvedDoctor, day, !closing));
  };

  if (!slots && !error) return <Skeleton height={300} />;

  return (
    <View style={{ gap: 16 }}>
      {error ? <Banner>{error}</Banner> : null}
      {!canEdit ? <Banner tone="info">Only the admin can change OPD times. You can view them here.</Banner> : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.xl }} contentContainerStyle={{ gap: 8, paddingHorizontal: space.xl }}>
        {days.map((d) => {
          const l = byDay.get(d) ?? [];
          const on = d === day;
          const closed = l.length > 0 && l.every((s) => !s.open);
          const date = parseISODate(d);
          return (
            <Pressable
              key={d}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${formatDateLong(d)}${l.length === 0 ? ", no OPD" : closed ? ", closed" : ""}`}
              onPress={() => setDay(d)}
              style={[styles.day, on && styles.dayOn]}
            >
              <T v="caption" color={on ? "#fff" : colors.muted} style={{ textTransform: "uppercase" }}>
                {date.toLocaleDateString("en-IN", { weekday: "short" })}
              </T>
              <T v="title" color={on ? "#fff" : colors.ink} style={{ lineHeight: 30 }}>
                {date.getDate()}
              </T>
              <View style={[styles.mark, { backgroundColor: l.length === 0 ? "transparent" : closed ? colors.crimson500 : colors.leaf500 }]} />
            </Pressable>
          );
        })}
      </ScrollView>

      <Card style={{ gap: 4 }}>
        <Row style={{ justifyContent: "space-between" }}>
          <View style={{ flex: 1 }}>
            <T v="heading">{parseISODate(day).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</T>
            <T v="small">{list.length ? `${booked} booked · ${openCount} of ${list.length} times open` : "No OPD on this day"}</T>
          </View>
          {canEdit && list.length ? (
            <Button
              title={openCount > 0 ? "Close day" : "Open day"}
              kind={openCount > 0 ? "danger" : "success"}
              size="sm"
              icon={openCount > 0 ? Lock : Unlock}
              loading={busy === "day"}
              disabled={!!busy}
              onPress={toggleDay}
            />
          ) : null}
        </Row>
      </Card>

      {list.length === 0 ? (
        <Card>
          <Empty icon={CalendarOff} title="No OPD times" body="Sundays and holidays have no OPD." />
        </Card>
      ) : (
        <View style={{ gap: 8 }}>
          {list.map((s) => (
            <View key={s.id} style={[styles.slot, !s.open && { backgroundColor: colors.sand }]}>
              <View style={{ flex: 1 }}>
                <T v="bodyStrong" color={s.open ? colors.ink : colors.muted}>
                  {formatTime(s.start_time)}
                </T>
                <T v="caption">
                  {s.booked_count}/{s.capacity} booked{!s.open ? " · closed" : ""}
                </T>
              </View>
              {canEdit ? (
                <Row gap={6}>
                  <IconButton
                    icon={Minus}
                    label={`Fewer places at ${formatTime(s.start_time)}`}
                    size={34}
                    disabled={!!busy || s.capacity <= Math.max(1, s.booked_count)}
                    onPress={() => run(s.id + "c", () => endpoints.staff.updateSlot(s.id, { capacity: s.capacity - 1 }))}
                  />
                  <T v="smallStrong" style={{ minWidth: 20, textAlign: "center" }}>
                    {s.capacity}
                  </T>
                  <IconButton
                    icon={Plus}
                    label={`More places at ${formatTime(s.start_time)}`}
                    size={34}
                    disabled={!!busy || s.capacity >= 50}
                    onPress={() => run(s.id + "c", () => endpoints.staff.updateSlot(s.id, { capacity: s.capacity + 1 }))}
                  />
                  <Switch
                    accessibilityLabel={`${formatTime(s.start_time)} open for booking`}
                    value={s.open}
                    disabled={!!busy}
                    onValueChange={(v) => run(s.id + "o", () => endpoints.staff.updateSlot(s.id, { open: v }))}
                    trackColor={{ true: colors.leaf500, false: colors.line }}
                    thumbColor="#fff"
                    style={{ marginLeft: 4 }}
                  />
                </Row>
              ) : null}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  day: { width: 60, paddingVertical: 10, borderRadius: radius.lg, alignItems: "center", backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, gap: 2 },
  dayOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  mark: { width: 6, height: 6, borderRadius: 3, marginTop: 2 },
  slot: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    minHeight: 60,
    borderRadius: radius.md,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.line,
  },
});
