import { useCallback, useEffect, useState } from "react";
import { Linking, Pressable, RefreshControl, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Link, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowRight, CalendarPlus, Clock, MapPin, Navigation, Phone, ShieldCheck, Stethoscope, Ticket, Users } from "lucide-react-native";
import { Avatar, Logo } from "@/components/brand";
import { StatusChip } from "@/components/status";
import { Button, Card, Chip, PressableCard, Row, SectionTitle, T } from "@/components/ui";
import { endpoints, type Appointment, type Doctor } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDateLong, formatTime, todayISO } from "@/lib/format";
import { directionsUrl, fullAddress, opdStatus, photos, services, site } from "@/lib/site";
import { colors, fonts, radius, shadow, space } from "@/lib/theme";

export default function Home() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { status, user } = useAuth();
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [next, setNext] = useState<Appointment | null>(null);
  const [opd, setOpd] = useState(() => opdStatus());
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [docs, mine] = await Promise.all([
      endpoints.doctors().catch(() => [] as Doctor[]),
      status === "authed" ? endpoints.myAppointments().catch(() => [] as Appointment[]) : Promise.resolve([] as Appointment[]),
    ]);
    setDoctor(docs[0] ?? null);
    const today = todayISO();
    const upcoming = mine
      .filter((a) => ["PENDING", "CONFIRMED", "REACHED"].includes(a.status) && a.slot?.slot_date >= today)
      .sort((a, b) => (a.slot.slot_date + a.slot.start_time).localeCompare(b.slot.slot_date + b.slot.start_time));
    setNext(upcoming[0] ?? null);
    setOpd(opdStatus());
  }, [status]);

  useEffect(() => {
    if (status !== "loading") void Promise.resolve().then(load);
  }, [status, load]);

  const cardW = Math.min(260, width * 0.66);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 40 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor={colors.crimson600}
          colors={[colors.crimson600]}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
        />
      }
    >
      <View style={styles.wrap}>
        <Row style={{ justifyContent: "space-between" }}>
          <Logo />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={status === "authed" ? "Your profile" : "Sign in"}
            onPress={() => (status === "authed" ? router.navigate("/profile") : router.push("/login"))}
            hitSlop={8}
          >
            {status === "authed" && user ? (
              <Avatar name={user.name} size={40} />
            ) : (
              <View style={styles.signIn}>
                <T v="smallStrong" color={colors.crimson700}>
                  Sign in
                </T>
              </View>
            )}
          </Pressable>
        </Row>

        {/* Hero */}
        <View style={styles.hero}>
          <Image source={photos.entrance} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} accessibilityLabel="Hospital entrance under the Hridyam sign" />
          <LinearGradient colors={["rgba(16,24,21,0.05)", "rgba(16,24,21,0.55)", "rgba(16,24,21,0.92)"]} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
          <View style={styles.heroBody}>
            <Chip
              label={opd.label}
              bg={opd.open ? "rgba(47,138,74,0.92)" : "rgba(255,255,255,0.92)"}
              fg={opd.open ? "#fff" : colors.ink}
              icon={Clock}
            />
            <T v="display" color="#fff" style={{ marginTop: 12 }} accessibilityRole="header">
              {status === "authed" && user ? `Namaste, ${user.name.split(" ")[0]}` : "Care that comes from the heart"}
            </T>
            <T v="body" color="rgba(255,255,255,0.86)" style={{ marginTop: 6 }}>
              OPD with {site.leadDoctor.name}, {site.leadDoctor.qualification}. Book a time and skip the queue at the counter.
            </T>
            <Row gap={10} style={{ marginTop: 18 }}>
              <Button title="Book a visit" icon={CalendarPlus} onPress={() => router.push("/book")} size="lg" style={{ flex: 1 }} />
              <Pressable
                accessibilityRole="link"
                accessibilityLabel="Directions to the hospital"
                onPress={() => Linking.openURL(directionsUrl)}
                style={({ pressed }) => [styles.roundBtn, pressed && { opacity: 0.85 }]}
              >
                <Navigation color={colors.ink} size={22} />
              </Pressable>
            </Row>
          </View>
        </View>

        {/* Next visit */}
        {next ? (
          <PressableCard onPress={() => router.navigate("/visits")} accessibilityLabel="Your next visit" style={{ gap: 10, borderColor: colors.crimson200 }}>
            <Row style={{ justifyContent: "space-between" }}>
              <T v="eyebrow">Your next visit</T>
              <StatusChip status={next.status} />
            </Row>
            <T v="heading">
              {formatDateLong(next.slot.slot_date)}
            </T>
            <Row gap={16}>
              <Row gap={6}>
                <Clock color={colors.muted} size={16} />
                <T v="small">{formatTime(next.slot.start_time)}</T>
              </Row>
              <Row gap={6}>
                <Users color={colors.muted} size={16} />
                <T v="small" numberOfLines={1}>
                  {next.patient?.name ?? "Patient"}
                </T>
              </Row>
            </Row>
            <Row gap={6}>
              <Ticket color={colors.crimson600} size={16} />
              <T v="smallStrong" color={colors.crimson700}>
                Pay ₹{next.price ?? site.fee} at the reception
              </T>
            </Row>
          </PressableCard>
        ) : null}

        {/* Quick actions */}
        <Row gap={10}>
          <QuickTile icon={CalendarPlus} label="Book" onPress={() => router.push("/book")} tint={colors.crimson600} bg={colors.crimson50} />
          <QuickTile icon={Clock} label="My visits" onPress={() => router.navigate("/visits")} tint={colors.saffron700} bg={colors.saffron100} />
          <QuickTile icon={MapPin} label="Directions" onPress={() => Linking.openURL(directionsUrl)} tint={colors.leaf700} bg={colors.leaf50} />
          {site.phone ? <QuickTile icon={Phone} label="Call" onPress={() => Linking.openURL(`tel:${site.phone}`)} tint={colors.ink} bg={colors.sand} /> : null}
        </Row>

        {/* Doctor */}
        <SectionTitle title="Your doctor" />
        <Card padded={false} style={{ overflow: "hidden" }}>
          <Image source={photos.nameplate} style={{ height: 150 }} contentFit="cover" accessibilityLabel={`${site.leadDoctor.name} nameplate`} />
          <View style={{ padding: space.lg, gap: 8 }}>
            <Row gap={10}>
              <View style={styles.docIcon}>
                <Stethoscope color={colors.crimson600} size={20} />
              </View>
              <View style={{ flex: 1 }}>
                <T v="heading">{doctor?.name ?? site.leadDoctor.name}</T>
                <T v="small">
                  {[doctor?.degree ?? site.leadDoctor.qualification, doctor?.specialization ?? site.leadDoctor.specialty].filter(Boolean).join(" · ")}
                </T>
              </View>
            </Row>
            <Button
              title="Book with the doctor"
              kind="secondary"
              icon={ArrowRight}
              onPress={() => router.push(doctor ? { pathname: "/book", params: { doctor: doctor.id } } : "/book")}
            />
          </View>
        </Card>

        {/* OPD timings */}
        <SectionTitle title="OPD timings" />
        <Card style={{ gap: 12 }}>
          <T v="smallStrong">{site.opd.days}</T>
          {site.opd.sessions.map((s) => (
            <Row key={s.label} style={{ justifyContent: "space-between" }}>
              <T v="body">{s.label}</T>
              <T v="bodyStrong">
                {formatTime(s.start)} – {formatTime(s.end)}
              </T>
            </Row>
          ))}
          <View style={styles.divider} />
          <T v="small" color={colors.crimson700}>
            {site.opd.closed}
          </T>
        </Card>
      </View>

      {/* Services carousel */}
      <View style={[styles.wrap, { paddingBottom: 0 }]}>
        <SectionTitle title="Services" />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={cardW + 12}
        decelerationRate="fast"
        contentContainerStyle={{ paddingHorizontal: space.xl, gap: 12, paddingVertical: 14 }}
      >
        {services.map((s) => (
          <Link key={s.slug} href={{ pathname: "/service/[slug]", params: { slug: s.slug } }} asChild>
            <Pressable accessibilityRole="link" accessibilityLabel={s.title} style={({ pressed }) => [styles.serviceCard, { width: cardW }, pressed && { opacity: 0.9 }]}>
              <Image source={s.image} style={{ height: 130 }} contentFit="cover" />
              <View style={{ padding: 14, gap: 4 }}>
                <T v="bodyStrong">{s.title}</T>
                <T v="small" numberOfLines={2}>
                  {s.short}
                </T>
              </View>
            </Pressable>
          </Link>
        ))}
      </ScrollView>

      <View style={styles.wrap}>
        {/* Visit */}
        <SectionTitle title="Visit us" />
        <Card padded={false} style={{ overflow: "hidden" }}>
          <Image source={photos.building} style={{ height: 170 }} contentFit="cover" accessibilityLabel="Vivanta building, home of the hospital" />
          <View style={{ padding: space.lg, gap: 12 }}>
            <Row gap={10} style={{ alignItems: "flex-start" }}>
              <MapPin color={colors.crimson600} size={20} />
              <View style={{ flex: 1 }}>
                <T v="bodyStrong">{site.name}</T>
                <T v="small">{fullAddress}</T>
              </View>
            </Row>
            <Button title="Get directions" icon={Navigation} kind="dark" onPress={() => Linking.openURL(directionsUrl)} />
          </View>
        </Card>

        <Row gap={10} style={{ alignItems: "flex-start", paddingHorizontal: 4 }}>
          <ShieldCheck color={colors.leaf500} size={18} />
          <T v="small" style={{ flex: 1 }}>
            No online payment needed. Pay the ₹{site.fee} consultation fee at the reception when you arrive.
          </T>
        </Row>
      </View>
    </ScrollView>
  );
}

function QuickTile({ icon: Icon, label, onPress, tint, bg }: { icon: typeof CalendarPlus; label: string; onPress: () => void; tint: string; bg: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.tileBtn, pressed && { backgroundColor: colors.sand }]}>
      <View style={[styles.tileIcon, { backgroundColor: bg }]}>
        <Icon color={tint} size={22} />
      </View>
      <T v="caption" color={colors.ink} style={{ fontFamily: fonts.bodySemi }} numberOfLines={1}>
        {label}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: space.xl, paddingBottom: space.xl, gap: space.xl, width: "100%", maxWidth: 720, alignSelf: "center" },
  signIn: { paddingHorizontal: 14, height: 38, borderRadius: radius.pill, backgroundColor: colors.crimson50, alignItems: "center", justifyContent: "center" },
  hero: { minHeight: 430, borderRadius: radius.xl, overflow: "hidden", justifyContent: "flex-end", backgroundColor: colors.night },
  heroBody: { padding: space.xl },
  roundBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  tileBtn: { flex: 1, alignItems: "center", gap: 8, paddingVertical: 14, borderRadius: radius.lg, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line },
  tileIcon: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  docIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.crimson50, alignItems: "center", justifyContent: "center" },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line },
  serviceCard: { backgroundColor: colors.paper, borderRadius: radius.lg, overflow: "hidden", borderWidth: 1, borderColor: colors.line, ...shadow },
});
