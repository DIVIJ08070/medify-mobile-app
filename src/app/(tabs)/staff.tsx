import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Linking, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ShieldAlert, UsersRound } from "lucide-react-native";
import { DayBar, DoctorChips } from "@/components/staff/common";
import { DoctorScreen } from "@/components/staff/doctor";
import { Reception } from "@/components/staff/reception";
import { Schedule } from "@/components/staff/schedule";
import { Banner, Card, Empty, ListRow, Screen, Segmented, Skeleton, T } from "@/components/ui";
import { isDesk, staffRoles, useAuth } from "@/lib/auth";
import { useDay } from "@/lib/live";
import { todayISO } from "@/lib/format";
import { site } from "@/lib/site";
import { colors } from "@/lib/theme";

type View3 = "reception" | "doctor" | "schedule";

export default function Staff() {
  const insets = useSafeAreaInsets();
  const { status, user } = useAuth();
  const roles = staffRoles(user);
  const desk = isDesk(roles);
  const [view, setView] = useState<View3 | null>(null);
  const [date, setDate] = useState(todayISO());
  const [doctorId, setDoctorId] = useState<string | undefined>();

  // Desk staff start on Reception; a doctor-only account only has the Doctor screen.
  const active: View3 = desk ? (view ?? "reception") : "doctor";
  const day = useDay(active === "doctor" ? todayISO() : date, doctorId, roles.size > 0);
  const { reload } = day;
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  if (status === "loading") {
    return (
      <Screen>
        <View style={{ paddingTop: insets.top, gap: 12 }}>
          <Skeleton height={40} />
          <Skeleton height={200} />
        </View>
      </Screen>
    );
  }

  if (roles.size === 0) {
    return (
      <Screen>
        <View style={{ paddingTop: insets.top }} />
        <Card>
          <Empty icon={ShieldAlert} title="For hospital staff" body="Ask the admin to add your e-mail on the Team page, then sign in again." />
        </Card>
      </Screen>
    );
  }

  const title = { reception: "Reception", doctor: day.data?.doctor.name ?? "Doctor screen", schedule: "OPD schedule" }[active];

  return (
    <Screen refreshing={day.refreshing} onRefresh={active === "schedule" ? undefined : day.refresh}>
      <View style={{ paddingTop: insets.top, gap: 4 }}>
        <T v="eyebrow">Staff area</T>
        <T v="title" accessibilityRole="header" numberOfLines={1}>
          {title}
        </T>
      </View>

      {desk ? (
        <Segmented
          value={active}
          onChange={setView}
          options={[
            ["reception", "Reception"],
            ["doctor", "Doctor"],
            ["schedule", "Schedule"],
          ]}
        />
      ) : null}

      {day.data && desk ? <DoctorChips doctors={day.data.doctors} value={day.data.doctor.id} onChange={setDoctorId} /> : null}
      {day.error && active !== "schedule" ? <Banner>{day.error}</Banner> : null}

      {active === "reception" ? (
        <>
          <DayBar date={date} onChange={setDate} />
          <Reception data={day.data} date={date} reload={day.reload} />
        </>
      ) : active === "doctor" ? (
        <DoctorScreen data={day.data} live={day.live} reload={day.reload} />
      ) : (
        <Schedule doctorId={day.data?.doctor.id ?? doctorId} canEdit={roles.has("admin")} />
      )}

      {roles.has("admin") ? (
        <Card padded={false}>
          <ListRow
            icon={UsersRound}
            title="Team & doctors"
            hint="Give reception or admin access on the website"
            onPress={() => Linking.openURL(`${site.website}/staff/team`)}
            tint={colors.inkSoft}
            tileBg={colors.sand}
            last
          />
        </Card>
      ) : null}
    </Screen>
  );
}
