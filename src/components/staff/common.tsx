import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { IconButton, Row, T } from "@/components/ui";
import type { DoctorRef } from "@/lib/api";
import { addDaysISO, parseISODate, todayISO } from "@/lib/format";
import { colors, fonts, radius } from "@/lib/theme";

export function sessionOf(start?: string): "Morning" | "Evening" | "Walk-ins" {
  if (!start) return "Walk-ins";
  return Number(start.slice(0, 2)) < 15 ? "Morning" : "Evening";
}

export function dayLabel(iso: string) {
  const t = todayISO();
  if (iso === t) return "Today";
  if (iso === addDaysISO(t, 1)) return "Tomorrow";
  if (iso === addDaysISO(t, -1)) return "Yesterday";
  return parseISODate(iso).toLocaleDateString("en-IN", { weekday: "long" });
}

export function DayBar({ date, onChange }: { date: string; onChange: (d: string) => void }) {
  const isToday = date === todayISO();
  return (
    <Row gap={8}>
      <View style={styles.dayBar}>
        <IconButton icon={ChevronLeft} label="Previous day" tone="ghost" onPress={() => onChange(addDaysISO(date, -1))} />
        <View style={{ flex: 1, alignItems: "center" }} accessibilityLiveRegion="polite">
          <T v="smallStrong">{dayLabel(date)}</T>
          <T v="caption">{parseISODate(date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</T>
        </View>
        <IconButton icon={ChevronRight} label="Next day" tone="ghost" onPress={() => onChange(addDaysISO(date, 1))} />
      </View>
      {!isToday ? (
        <Pressable accessibilityRole="button" onPress={() => onChange(todayISO())} style={styles.today}>
          <T v="smallStrong" color="#fff">
            Today
          </T>
        </Pressable>
      ) : null}
    </Row>
  );
}

/** Doctor switcher for the front desk; hidden when there is only one doctor. */
export function DoctorChips({ doctors, value, onChange }: { doctors: DoctorRef[]; value?: string; onChange: (id: string) => void }) {
  if (doctors.length < 2) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {doctors.map((d) => {
        const on = d.id === value;
        return (
          <Pressable
            key={d.id}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(d.id)}
            style={[styles.chip, on && { backgroundColor: colors.ink, borderColor: colors.ink }]}
          >
            <T v="smallStrong" color={on ? "#fff" : colors.ink}>
              {d.name}
            </T>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function Stat({ value, label, bg, fg }: { value: number; label: string; bg: string; fg: string }) {
  return (
    <View style={[styles.stat, { backgroundColor: bg }]} accessible accessibilityLabel={`${value} ${label}`}>
      <T style={{ fontFamily: fonts.display, fontSize: 26, lineHeight: 30, color: fg }}>{value}</T>
      <T v="caption" color={fg} numberOfLines={1} style={{ textTransform: "uppercase", letterSpacing: 0.6, fontFamily: fonts.bodyBold, fontSize: 10 }}>
        {label}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  dayBar: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.paper,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 4,
    minHeight: 52,
  },
  today: { height: 52, paddingHorizontal: 18, borderRadius: radius.pill, backgroundColor: colors.ink, alignItems: "center", justifyContent: "center" },
  chip: { paddingHorizontal: 14, height: 38, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper, justifyContent: "center" },
  stat: { flex: 1, minWidth: 0, borderRadius: radius.md, paddingVertical: 12, paddingHorizontal: 10, gap: 2, borderWidth: 1, borderColor: "rgba(22,33,29,0.06)" },
});
