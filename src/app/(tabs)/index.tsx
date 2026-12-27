import { useCallback, useEffect, useState } from "react";
import { Linking, Pressable, RefreshControl, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { ArrowRight, ArrowUpRight, CalendarPlus, Clock, IndianRupee, MapPin, Navigation, ShieldCheck, Sparkles, Ticket, Users } from "lucide-react-native";
import { Avatar, Logo } from "@/components/brand";
import { BrandHeader } from "@/components/header";
import { Press, PulseDot, Reveal } from "@/components/motion";
import { StatusChip } from "@/components/status";
import { Button, Row, SectionTitle, Skeleton, T } from "@/components/ui";
import { endpoints, type Appointment, type Doctor, type Slot } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatTime, nowInIndia, parseISODate, todayISO, toMinutes } from "@/lib/format";
import { directionsUrl, fullAddress, opdStatus, photos, services, site } from "@/lib/site";
import { colors, elevation, fonts, gradients, radius, space } from "@/lib/theme";

const ACTIVE = ["PENDING", "CONFIRMED", "REACHED"];

export default function Home() {
  const { width } = useWindowDimensions();
  const { status, user } = useAuth();
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [next, setNext] = useState<Appointment | null>(null);
  const [freeSlot, setFreeSlot] = useState<Slot | null | undefined>(undefined);
  const [opd, setOpd] = useState(() => opdStatus());
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [docs, mine] = await Promise.all([
      endpoints.doctors().catch(() => [] as Doctor[]),
      status === "authed" ? endpoints.myAppointments().catch(() => [] as Appointment[]) : Promise.resolve([] as Appointment[]),
    ]);
    const doc = docs[0] ?? null;
    setDoctor(doc);
    const today = todayISO();
    const upcoming = mine
      .filter((a) => ACTIVE.includes(a.status) && a.slot?.slot_date >= today)
      .sort((a, b) => (a.slot.slot_date + a.slot.start_time).localeCompare(b.slot.slot_date + b.slot.start_time));
    setNext(upcoming[0] ?? null);
    setOpd(opdStatus());
    if (doc) {
      const slots = await endpoints.slots(doc.id).catch(() => [] as Slot[]);
      const { minutes } = nowInIndia();
      const free = slots
        .filter((s) => s.available && (s.slot_date > today || (s.slot_date === today && toMinutes(s.start_time) > minutes)))
        .sort((a, b) => (a.slot_date + a.start_time).localeCompare(b.slot_date + b.start_time));
      setFreeSlot(free[0] ?? null);
    } else setFreeSlot(null);
  }, [status]);

  useEffect(() => {
    if (status !== "loading") void Promise.resolve().then(load);
  }, [status, load]);

  const first = user?.name.split(" ")[0];
  const cardW = Math.min(220, width * 0.56);
  const bookWithDoctor = () => router.push(doctor ? { pathname: "/book", params: { doctor: doctor.id } } : "/book");

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentContainerStyle={{ paddingBottom: 48 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor="#fff"
          colors={[colors.crimson600]}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
        />
      }
    >
      <BrandHeader overlap={72}>
        <Row style={{ justifyContent: "space-between" }}>
          <Logo light size={34} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={status === "authed" ? "Your profile" : "Sign in"}
            onPress={() => (status === "authed" ? router.navigate("/profile") : router.push("/login"))}
            hitSlop={8}
          >
            {status === "authed" && user ? (
              <Avatar name={user.name} size={42} ring bg={colors.crimson100} fg={colors.crimson800} />
            ) : (
              <View style={styles.signIn}>
                <T v="smallStrong" color="#fff">
                  Sign in
                </T>
              </View>
            )}
          </Pressable>
        </Row>

        <Reveal index={0} style={{ gap: 12 }}>
          <View style={styles.statusPill}>
            <PulseDot color={opd.open ? "#7be495" : "#ffd29a"} active={opd.open} />
            <T v="caption" color="#fff" style={{ fontFamily: fonts.bodySemi }}>
              {opd.label}
            </T>
          </View>
          <T style={styles.heroTitle} accessibilityRole="header">
            {status === "authed" && first ? `Namaste,\n${first}` : "Care that comes\nfrom the heart"}
          </T>
          <T v="body" color="rgba(255,255,255,0.82)">
            {site.leadDoctor.name} · {site.leadDoctor.qualification}
          </T>
        </Reveal>
      </BrandHeader>

      <View style={styles.wrap}>
        {/* Floating action card */}
        <Reveal index={1} style={{ marginTop: -72 }}>
          {next ? <NextVisit appt={next} /> : <BookCard slot={freeSlot} onBook={bookWithDoctor} />}
        </Reveal>

        {/* Quick actions */}
        <Reveal index={2}>
          <Row gap={10}>
            <QuickTile icon={Ticket} label="My visits" onPress={() => router.navigate("/visits")} tint={colors.saffron700} bg={colors.saffron100} />
            <QuickTile icon={Users} label="Family" onPress={() => router.push(status === "authed" ? "/family" : "/login")} tint={colors.crimson600} bg={colors.crimson50} />
            <QuickTile icon={MapPin} label="Directions" onPress={() => Linking.openURL(directionsUrl)} tint={colors.leaf700} bg={colors.leaf50} />
          </Row>
        </Reveal>

        {/* Today at the OPD */}
        <Reveal index={3}>
          <OpdToday />
        </Reveal>

        {/* Doctor */}
        <Reveal index={4} style={{ gap: space.xl }}>
          <SectionTitle title="Your doctor" />
          <Press accessibilityRole="button" accessibilityLabel={`Book with ${doctor?.name ?? site.leadDoctor.name}`} onPress={bookWithDoctor} style={[styles.card, styles.doctor]}>
            <Image source={photos.cabin} style={styles.docPhoto} contentFit="cover" transition={200} accessibilityLabel="Doctor's cabin" />
            <View style={{ flex: 1, gap: 6, paddingVertical: 4 }}>
              <T v="heading" numberOfLines={2}>
                {doctor?.name ?? site.leadDoctor.name}
              </T>
              <T v="small" numberOfLines={2}>
                {[doctor?.degree ?? site.leadDoctor.qualification, doctor?.specialization ?? site.leadDoctor.specialty].filter(Boolean).join(" · ")}
              </T>
              <Row gap={6} style={{ flexWrap: "wrap", marginTop: 2 }}>
                <MiniTag icon={Clock} label="Mon–Sat" />
                <MiniTag icon={IndianRupee} label={`${site.fee} fee`} />
              </Row>
              <Row gap={4} style={{ marginTop: 4 }}>
                <T v="smallStrong" color={colors.crimson600}>
                  Book a visit
                </T>
                <ArrowRight color={colors.crimson600} size={16} strokeWidth={2.4} />
              </Row>
            </View>
          </Press>
        </Reveal>
      </View>

      {/* Services */}
      <Reveal index={5}>
        <View style={[styles.wrap, { paddingBottom: 0 }]}>
          <SectionTitle title="Inside Hridyam" subtitle="Everything under one roof" />
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={cardW + 12}
          decelerationRate="fast"
          contentContainerStyle={{ paddingHorizontal: space.xl, gap: 12, paddingTop: 18, paddingBottom: 8 }}
        >
          {services.map((s) => (
            <Press
              key={s.slug}
              accessibilityRole="link"
              accessibilityLabel={s.title}
              onPress={() => router.push({ pathname: "/service/[slug]", params: { slug: s.slug } })}
              style={[styles.service, { width: cardW }]}
            >
                <Image source={s.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
                <LinearGradient colors={gradients.night} locations={[0.35, 0.7, 1]} style={StyleSheet.absoluteFill} />
                <View style={styles.serviceArrow}>
                  <ArrowUpRight color={colors.ink} size={16} strokeWidth={2.4} />
                </View>
                <View style={{ padding: 16, gap: 4 }}>
                  <T style={styles.serviceTitle}>{s.title}</T>
                  <T v="caption" color="rgba(255,255,255,0.8)" numberOfLines={2}>
                    {s.short}
                  </T>
                </View>
            </Press>
          ))}
        </ScrollView>
      </Reveal>

      <View style={[styles.wrap, { paddingTop: space.xl }]}>
        {/* Visit us */}
        <Reveal index={6} style={{ gap: space.xl }}>
          <SectionTitle title="Visit us" />
          <View style={[styles.card, { overflow: "hidden" }]}>
            <View style={{ height: 180 }}>
              <Image source={photos.building} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} accessibilityLabel="Vivanta building, home of the hospital" />
              <LinearGradient colors={["rgba(16,24,21,0)", "rgba(16,24,21,0.45)"]} style={StyleSheet.absoluteFill} />
            </View>
            <View style={{ padding: space.lg, gap: 14 }}>
              <Row gap={12} style={{ alignItems: "flex-start" }}>
                <View style={[styles.iconTile, { backgroundColor: colors.crimson50 }]}>
                  <MapPin color={colors.crimson600} size={20} />
                </View>
                <View style={{ flex: 1 }}>
                  <T v="bodyStrong">{site.name}</T>
                  <T v="small">{fullAddress}</T>
                </View>
              </Row>
              <Button title="Get directions" icon={Navigation} kind="dark" onPress={() => Linking.openURL(directionsUrl)} />
            </View>
          </View>
        </Reveal>

        <Row gap={10} style={styles.payNote}>
          <ShieldCheck color={colors.leaf700} size={18} />
          <T v="small" color={colors.leaf700} style={{ flex: 1 }}>
            No online payment. Pay the ₹{site.fee} consultation fee at the reception when you arrive.
          </T>
        </Row>
      </View>
    </ScrollView>
  );
}

/** Floating card for people without a visit: the next free time and the main button. */
function BookCard({ slot, onBook }: { slot: Slot | null | undefined; onBook: () => void }) {
  const day = slot ? dayWord(slot.slot_date) : null;
  return (
    <View style={[styles.card, styles.float]}>
      <Row style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Row gap={6}>
            <Sparkles color={colors.saffron500} size={14} />
            <T v="eyebrow" color={colors.saffron700}>
              Next free time
            </T>
          </Row>
          {slot === undefined ? (
            <Skeleton height={34} style={{ width: 180, marginTop: 4 }} />
          ) : slot ? (
            <T v="title" numberOfLines={1}>
              {day} · {formatTime(slot.start_time)}
            </T>
          ) : (
            <T v="heading">Book your OPD visit</T>
          )}
          <T v="small">Skip the queue at the counter. Takes under a minute.</T>
        </View>
      </Row>
      <Row gap={10}>
        <Button title="Book a visit" icon={CalendarPlus} onPress={onBook} size="lg" style={{ flex: 1 }} />
        <Press accessibilityRole="link" accessibilityLabel="Directions to the hospital" onPress={() => Linking.openURL(directionsUrl)} style={styles.roundBtn}>
          <Navigation color={colors.ink} size={22} />
        </Press>
      </Row>
    </View>
  );
}

/** Floating card for people with a visit coming up: a small ticket. */
function NextVisit({ appt }: { appt: Appointment }) {
  const d = parseISODate(appt.slot.slot_date);
  return (
    <Press accessibilityRole="button" accessibilityLabel="Your next visit" onPress={() => router.navigate("/visits")} style={[styles.card, styles.float, { gap: 0, padding: 0, overflow: "hidden" }]}>
      <Row gap={16} style={{ padding: space.lg }}>
        <View style={styles.dateBlock}>
          <T v="caption" color="rgba(255,255,255,0.85)" style={{ textTransform: "uppercase", fontFamily: fonts.bodyBold }}>
            {d.toLocaleDateString("en-IN", { month: "short" })}
          </T>
          <T style={{ fontFamily: fonts.display, fontSize: 30, lineHeight: 34, color: "#fff" }}>{d.getDate()}</T>
          <T v="caption" color="rgba(255,255,255,0.85)">
            {d.toLocaleDateString("en-IN", { weekday: "short" })}
          </T>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Row style={{ justifyContent: "space-between" }}>
            <T v="eyebrow">Your next visit</T>
            <StatusChip status={appt.status} />
          </Row>
          <T v="title">{formatTime(appt.slot.start_time)}</T>
          <T v="small" numberOfLines={1}>
            {appt.patient?.name ?? "Patient"} · {appt.doctor?.name ?? site.leadDoctor.name}
          </T>
        </View>
      </Row>
      <View style={styles.ticketFoot}>
        <Ticket color={colors.crimson600} size={16} />
        <T v="smallStrong" color={colors.crimson700} style={{ flex: 1 }}>
          {appt.status === "REACHED" ? "You're checked in. See your place in the queue" : `Pay ₹${appt.price ?? site.fee} at the reception`}
        </T>
        <ArrowRight color={colors.crimson700} size={16} />
      </View>
    </Press>
  );
}

/** The day's two OPD sessions on one line, with a marker for the time now. */
function OpdToday() {
  const { day, minutes } = nowInIndia();
  const start = toMinutes(site.opd.sessions[0].start) - 60;
  const end = toMinutes(site.opd.sessions[site.opd.sessions.length - 1].end) + 60;
  const pct = (m: number) => `${Math.max(0, Math.min(100, ((m - start) / (end - start)) * 100))}%` as const;
  const closed = day === 0;
  const showNow = !closed && minutes >= start && minutes <= end;
  return (
    <View style={[styles.card, { padding: space.lg, gap: 14 }]}>
      <View style={{ gap: 2 }}>
        <T v="heading">Today at the OPD</T>
        <T v="caption">Open {site.opd.days}</T>
      </View>
      {closed ? (
        <T v="body">The OPD is closed on Sundays. It opens again on Monday at {formatTime(site.opd.sessions[0].start)}.</T>
      ) : (
        <>
          <View style={styles.track}>
            {site.opd.sessions.map((s) => (
              <View
                key={s.label}
                style={[
                  styles.session,
                  { left: pct(toMinutes(s.start)), width: `${((toMinutes(s.end) - toMinutes(s.start)) / (end - start)) * 100}%` },
                  minutes >= toMinutes(s.end) && { backgroundColor: colors.crimson100 },
                ]}
              />
            ))}
            {showNow ? (
              <View style={[styles.now, { left: pct(minutes) }]}>
                <View style={styles.nowDot} />
              </View>
            ) : null}
          </View>
          <Row gap={12}>
            {site.opd.sessions.map((s) => {
              const live = minutes >= toMinutes(s.start) && minutes < toMinutes(s.end);
              return (
                <View key={s.label} style={[styles.sessionBox, live && { backgroundColor: colors.leaf50, borderColor: colors.leaf100 }]}>
                  <Row gap={6}>
                    {live ? <PulseDot /> : null}
                    <T v="caption" color={live ? colors.leaf700 : colors.muted} style={{ fontFamily: fonts.bodyBold, textTransform: "uppercase", letterSpacing: 0.8 }}>
                      {live ? "Now" : s.label}
                    </T>
                  </Row>
                  <T v="bodyStrong" numberOfLines={1} adjustsFontSizeToFit>
                    {shortTime(s.start)} – {shortTime(s.end)}
                  </T>
                </View>
              );
            })}
          </Row>
        </>
      )}
    </View>
  );
}

function QuickTile({ icon: Icon, label, onPress, tint, bg }: { icon: typeof CalendarPlus; label: string; onPress: () => void; tint: string; bg: string }) {
  return (
    <Press accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[styles.card, styles.tileBtn]}>
      <View style={[styles.iconTile, { backgroundColor: bg }]}>
        <Icon color={tint} size={22} />
      </View>
      <T v="caption" color={colors.ink} style={{ fontFamily: fonts.bodySemi }} numberOfLines={1}>
        {label}
      </T>
    </Press>
  );
}

function MiniTag({ icon: Icon, label }: { icon: typeof Clock; label: string }) {
  return (
    <Row gap={4} style={styles.miniTag}>
      <Icon color={colors.inkSoft} size={12} strokeWidth={2.4} />
      <T v="caption" color={colors.inkSoft} style={{ fontFamily: fonts.bodySemi }}>
        {label}
      </T>
    </Row>
  );
}

/** "11:00" → "11 AM", "18:30" → "6:30 PM" */
function shortTime(hhmm: string) {
  return formatTime(hhmm).replace(":00", "");
}

function dayWord(iso: string) {
  const today = todayISO();
  const t = parseISODate(today);
  t.setDate(t.getDate() + 1);
  const tomorrow = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
  if (iso === today) return "Today";
  if (iso === tomorrow) return "Tomorrow";
  return parseISODate(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: space.xl, paddingBottom: space.xl, gap: space.xl, width: "100%", maxWidth: 720, alignSelf: "center" },
  card: { backgroundColor: colors.paper, borderRadius: 24, borderCurve: "continuous", borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(22,33,29,0.08)", ...elevation.card },
  float: { padding: space.xl, gap: 18, ...elevation.raised },
  signIn: { paddingHorizontal: 16, height: 38, borderRadius: radius.pill, backgroundColor: "rgba(255,255,255,0.16)", borderWidth: 1, borderColor: "rgba(255,255,255,0.35)", alignItems: "center", justifyContent: "center" },
  statusPill: { flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: "rgba(0,0,0,0.18)" },
  heroTitle: { fontFamily: fonts.display, fontSize: 38, lineHeight: 44, letterSpacing: -1, color: "#fff" },
  roundBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.sand, alignItems: "center", justifyContent: "center" },
  dateBlock: { width: 68, paddingVertical: 10, borderRadius: 18, borderCurve: "continuous", backgroundColor: colors.crimson600, alignItems: "center" },
  ticketFoot: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: space.lg, paddingVertical: 12, backgroundColor: colors.crimson50, borderTopWidth: 1, borderTopColor: colors.crimson100, borderStyle: "dashed" },
  tileBtn: { flex: 1, alignItems: "center", gap: 8, paddingVertical: 16, borderRadius: 20 },
  iconTile: { width: 44, height: 44, borderRadius: 14, borderCurve: "continuous", alignItems: "center", justifyContent: "center" },
  track: { height: 12, borderRadius: 6, backgroundColor: colors.sand, marginVertical: 6 },
  session: { position: "absolute", top: 0, bottom: 0, borderRadius: 6, backgroundColor: colors.crimson500 },
  now: { position: "absolute", top: -6, bottom: -6, width: 3, marginLeft: -1.5, borderRadius: 2, backgroundColor: colors.ink, alignItems: "center" },
  nowDot: { position: "absolute", top: -5, width: 10, height: 10, borderRadius: 5, backgroundColor: colors.ink, borderWidth: 2, borderColor: "#fff" },
  sessionBox: { flex: 1, gap: 4, padding: 12, borderRadius: 16, borderCurve: "continuous", backgroundColor: colors.canvas, borderWidth: 1, borderColor: colors.line },
  doctor: { flexDirection: "row", gap: 16, padding: 14 },
  docPhoto: { width: 108, height: 132, borderRadius: 18, borderCurve: "continuous" },
  miniTag: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.sand },
  service: { height: 250, borderRadius: 24, borderCurve: "continuous", overflow: "hidden", justifyContent: "flex-end", backgroundColor: colors.night, ...elevation.card },
  serviceArrow: { position: "absolute", top: 12, right: 12, width: 32, height: 32, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.92)", alignItems: "center", justifyContent: "center" },
  serviceTitle: { fontFamily: fonts.display, fontSize: 20, lineHeight: 24, color: "#fff" },
  payNote: { alignItems: "flex-start", padding: 14, borderRadius: 16, backgroundColor: colors.leaf50 },
});
