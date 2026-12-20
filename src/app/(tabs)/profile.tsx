import { Linking, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Clock, Globe, LogIn, LogOut, MapPin, Phone, ShieldCheck, Stethoscope, Users } from "lucide-react-native";
import { Avatar } from "@/components/brand";
import { Button, Card, Chip, ListRow, Row, Screen, Skeleton, T } from "@/components/ui";
import { staffRoles, useAuth } from "@/lib/auth";
import { confirm } from "@/lib/confirm";
import { formatTime } from "@/lib/format";
import { directionsUrl, fullAddress, site } from "@/lib/site";
import { colors } from "@/lib/theme";
import Constants from "expo-constants";

const roleLabel = { admin: "Admin", receptionist: "Reception", doctor: "Doctor" } as const;

export default function Profile() {
  const insets = useSafeAreaInsets();
  const { status, user, logout } = useAuth();
  const roles = staffRoles(user);

  return (
    <Screen>
      <View style={{ paddingTop: insets.top, gap: 4 }}>
        <T v="eyebrow">Account</T>
        <T v="title" accessibilityRole="header">
          Me
        </T>
      </View>

      {status === "loading" ? (
        <Skeleton height={96} />
      ) : status === "authed" && user ? (
        <Card style={{ gap: 12 }}>
          <Row>
            <Avatar name={user.name} size={56} />
            <View style={{ flex: 1 }}>
              <T v="heading" numberOfLines={1}>
                {user.name}
              </T>
              <T v="small" numberOfLines={1}>
                {user.email}
              </T>
            </View>
          </Row>
          {roles.size ? (
            <Row gap={6}>
              {[...roles].map((r) => (
                <Chip key={r} label={roleLabel[r]} bg={r === "admin" ? colors.ink : colors.saffron100} fg={r === "admin" ? "#fff" : colors.saffron700} icon={ShieldCheck} />
              ))}
            </Row>
          ) : null}
        </Card>
      ) : (
        <Card style={{ gap: 12 }}>
          <T v="heading">Sign in to Hridyam</T>
          <T v="small">Book visits for your family and follow your place in the queue live.</T>
          <Button title="Sign in" icon={LogIn} onPress={() => router.push("/login")} />
        </Card>
      )}

      {status === "authed" ? (
        <Card padded={false}>
          <ListRow icon={Users} title="Family members" hint="People you book for" onPress={() => router.push("/family")} />
          {roles.size ? (
            <ListRow
              icon={Stethoscope}
              title="Staff area"
              hint={roles.has("admin") || roles.has("receptionist") ? "Reception, doctor screen, schedule" : "Your patients today"}
              onPress={() => router.navigate("/staff")}
              tint={colors.leaf700}
              tileBg={colors.leaf50}
              last
            />
          ) : (
            <ListRow icon={Clock} title="My visits" hint="Upcoming and past" onPress={() => router.navigate("/visits")} last />
          )}
        </Card>
      ) : null}

      <T v="heading">Hospital</T>
      <Card padded={false}>
        <ListRow icon={MapPin} title="Directions" hint={fullAddress} onPress={() => Linking.openURL(directionsUrl)} tint={colors.leaf700} tileBg={colors.leaf50} />
        <ListRow
          icon={Clock}
          title="OPD timings"
          hint={`${site.opd.days} · ${site.opd.sessions.map((s) => `${formatTime(s.start)}–${formatTime(s.end)}`).join(", ")}`}
          tint={colors.saffron700}
          tileBg={colors.saffron100}
        />
        {site.phone ? <ListRow icon={Phone} title="Call the hospital" hint={site.phone} onPress={() => Linking.openURL(`tel:${site.phone}`)} /> : null}
        <ListRow icon={Globe} title="Website" hint="hridyam-hospital.vercel.app" onPress={() => Linking.openURL(site.website)} tint={colors.inkSoft} tileBg={colors.sand} last />
      </Card>

      {status === "authed" ? (
        <Button
          title="Sign out"
          kind="danger"
          icon={LogOut}
          onPress={async () => {
            if (await confirm("Sign out?", "You can sign in again any time.", "Sign out")) await logout();
          }}
        />
      ) : null}

      <T v="caption" style={{ textAlign: "center" }}>
        {site.name} · App {Constants.expoConfig?.version ?? "1.0.0"}
      </T>
    </Screen>
  );
}
