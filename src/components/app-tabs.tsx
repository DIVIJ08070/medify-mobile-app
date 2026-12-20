import { NativeTabs } from "expo-router/native-tabs";
import { staffRoles, useAuth } from "@/lib/auth";
import { colors, fonts } from "@/lib/theme";

/** Native tab bar: iOS UITabBar (Liquid Glass on iOS 26) and Android Material bottom navigation. */
export default function AppTabs() {
  const { user } = useAuth();
  const isStaff = staffRoles(user).size > 0;
  return (
    <NativeTabs
      tintColor={colors.crimson600}
      iconColor={{ default: colors.muted, selected: colors.crimson600 }}
      indicatorColor={colors.crimson100}
      labelStyle={{ fontFamily: fonts.bodySemi, fontSize: 11 }}
      backgroundColor={colors.paper}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "house", selected: "house.fill" }} md="home" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="visits">
        <NativeTabs.Trigger.Label>Visits</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "calendar", selected: "calendar" }} md="calendar_month" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="staff" hidden={!isStaff}>
        <NativeTabs.Trigger.Label>Staff</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "stethoscope", selected: "stethoscope" }} md="medical_services" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>Me</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "person.crop.circle", selected: "person.crop.circle.fill" }} md="account_circle" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
