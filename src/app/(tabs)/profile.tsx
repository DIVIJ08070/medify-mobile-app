import { Linking, ScrollView, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import {
  Clock,
  Globe,
  LogIn,
  LogOut,
  MapPin,
  Phone,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react-native";
import { Avatar } from "@/components/brand";
import { BrandHeader } from "@/components/header";
import { Reveal } from "@/components/motion";
import { Button, Card, ListRow, Row, Skeleton, T } from "@/components/ui";
import { staffRoles, useAuth } from "@/lib/auth";
import { confirm } from "@/lib/confirm";
import { formatTime } from "@/lib/format";
import { directionsUrl, fullAddress, site } from "@/lib/site";
import { colors, elevation, fonts, radius, space } from "@/lib/theme";
import Constants from "expo-constants";

const roleLabel = {
  admin: "Admin",
  receptionist: "Reception",
  doctor: "Doctor",
} as const;

export default function Profile() {
  const { status, user, logout } = useAuth();
  const roles = staffRoles(user);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentContainerStyle={{ paddingBottom: 48 }}
    >
      <BrandHeader overlap={status === "authed" ? 0 : 56}>
        <T v="eyebrow" color="rgba(255,255,255,0.8)">
          Account
        </T>
        {status === "loading" ? (
          <Skeleton
            height={72}
            style={{ backgroundColor: "rgba(255,255,255,0.18)" }}
          />
        ) : status === "authed" && user ? (
          <Reveal index={0} style={{ gap: 14 }}>
            <Row gap={16}>
              <Avatar
                name={user.name}
                size={72}
                ring
                bg={colors.crimson100}
                fg={colors.crimson800}
              />
              <View style={{ flex: 1, gap: 2 }}>
                <T style={styles.name} numberOfLines={2}>
                  {user.name}
                </T>
                <T v="small" color="rgba(255,255,255,0.8)" numberOfLines={1}>
                  {user.email}
                </T>
              </View>
            </Row>
            {roles.size ? (
              <Row gap={6}>
                {[...roles].map((r) => (
                  <Row key={r} gap={4} style={styles.role}>
                    <ShieldCheck color="#fff" size={12} strokeWidth={2.5} />
                    <T
                      v="caption"
                      color="#fff"
                      style={{ fontFamily: fonts.bodyBold }}
                    >
                      {roleLabel[r]}
                    </T>
                  </Row>
                ))}
              </Row>
            ) : null}
          </Reveal>
        ) : (
          <T style={styles.name}>Welcome to Hridyam</T>
        )}
      </BrandHeader>

      <View style={styles.wrap}>
        {status === "guest" ? (
          <Card style={{ gap: 12, marginTop: -56, ...elevation.raised }}>
            <T v="heading">Sign in to book</T>
            <T v="small">
              Book visits for your family and follow your place in the queue
              live.
            </T>
            <Button
              title="Sign in"
              icon={LogIn}
              onPress={() => router.push("/login")}
            />
          </Card>
        ) : null}

        {status === "authed" ? (
          <Card padded={false}>
            <ListRow
              icon={Users}
              title="Family members"
              hint="People you book for"
              onPress={() => router.push("/family")}
            />
            {roles.size ? (
              <ListRow
                icon={Stethoscope}
                title="Staff area"
                hint={
                  roles.has("admin") || roles.has("receptionist")
                    ? "Reception, doctor screen, schedule"
                    : "Your patients today"
                }
                onPress={() => router.navigate("/staff")}
                tint={colors.leaf700}
                tileBg={colors.leaf50}
                last
              />
            ) : (
              <ListRow
                icon={Clock}
                title="My visits"
                hint="Upcoming and past"
                onPress={() => router.navigate("/visits")}
                last
              />
            )}
          </Card>
        ) : null}

        <T v="heading" style={{ marginBottom: -space.sm }}>
          Hospital
        </T>
        <Card padded={false}>
          <ListRow
            icon={MapPin}
            title="Directions"
            hint={fullAddress}
            onPress={() => Linking.openURL(directionsUrl)}
            tint={colors.leaf700}
            tileBg={colors.leaf50}
          />
          <ListRow
            icon={Clock}
            title="OPD timings"
            hint={`${site.opd.days} · ${site.opd.sessions.map((s) => `${formatTime(s.start)}–${formatTime(s.end)}`).join(", ")}`}
            tint={colors.saffron700}
            tileBg={colors.saffron100}
          />
          {site.phone ? (
            <ListRow
              icon={Phone}
              title="Call the hospital"
              hint={site.phone}
              onPress={() => Linking.openURL(`tel:${site.phone}`)}
            />
          ) : null}
          <ListRow
            icon={Globe}
            title="Website"
            hint="hridyam-hospital.vercel.app"
            onPress={() => Linking.openURL(site.website)}
            tint={colors.inkSoft}
            tileBg={colors.sand}
            last
          />
        </Card>

        {status === "authed" ? (
          <Button
            title="Sign out"
            kind="danger"
            icon={LogOut}
            onPress={async () => {
              if (
                await confirm(
                  "Sign out?",
                  "You can sign in again any time.",
                  "Sign out",
                )
              )
                await logout();
            }}
          />
        ) : null}

        <T v="caption" style={{ textAlign: "center" }}>
          {site.name} · App {Constants.expoConfig?.version ?? "1.0.0"}
        </T>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: {
    padding: space.xl,
    gap: space.xl,
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
  },
  name: {
    fontFamily: fonts.display,
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: -0.5,
    color: "#fff",
  },
  role: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: "rgba(0,0,0,0.2)",
  },
});
