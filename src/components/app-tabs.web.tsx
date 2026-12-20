import { Pressable, StyleSheet, Text, View } from "react-native";
import { Tabs, TabList, TabSlot, TabTrigger, type TabTriggerSlotProps } from "expo-router/ui";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CalendarDays, House, Stethoscope, UserRound } from "lucide-react-native";
import { staffRoles, useAuth } from "@/lib/auth";
import { colors, fonts } from "@/lib/theme";
import type { IconType } from "./ui";

/** Web build: a phone-style bottom tab bar (native tabs only exist on iOS and Android). */
export default function AppTabs() {
  const { user } = useAuth();
  const isStaff = staffRoles(user).size > 0;
  const insets = useSafeAreaInsets();
  return (
    <Tabs style={{ flex: 1 }}>
      <TabSlot style={{ flex: 1 }} />
      <TabList style={[s.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
        <TabTrigger name="index" href="/" asChild>
          <TabButton icon={House} label="Home" />
        </TabTrigger>
        <TabTrigger name="visits" href="/visits" asChild>
          <TabButton icon={CalendarDays} label="Visits" />
        </TabTrigger>
        <TabTrigger name="staff" href="/staff" asChild>
          <TabButton icon={Stethoscope} label="Staff" hidden={!isStaff} />
        </TabTrigger>
        <TabTrigger name="profile" href="/profile" asChild>
          <TabButton icon={UserRound} label="Me" />
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}

function TabButton({ icon: Icon, label, isFocused, hidden, ...props }: Omit<TabTriggerSlotProps, "ref"> & { icon: IconType; label: string; hidden?: boolean }) {
  if (hidden) return null;
  const c = isFocused ? colors.crimson600 : colors.muted;
  return (
    <Pressable {...props} accessibilityRole="tab" accessibilityState={{ selected: !!isFocused }} style={s.item}>
      <View style={[s.pill, isFocused && { backgroundColor: colors.crimson100 }]}>
        <Icon color={c} size={22} strokeWidth={isFocused ? 2.4 : 2} />
      </View>
      <Text style={[s.label, { color: c }]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  bar: {
    flexDirection: "row",
    backgroundColor: colors.paper,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
    paddingTop: 6,
  },
  item: { flex: 1, alignItems: "center", gap: 2, minHeight: 52 },
  pill: { width: 56, height: 30, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  label: { fontFamily: fonts.bodySemi, fontSize: 11 },
});
