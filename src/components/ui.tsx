import { useEffect, useState, type ComponentRef, type ReactNode, type Ref } from "react";
import {
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type PressableProps,
  type ScrollViewProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import * as Haptics from "expo-haptics";
import { AlertCircle, CheckCircle2, ChevronRight, Info } from "lucide-react-native";
import { colors, elevation, fonts, HIT, radius, space } from "@/lib/theme";
import { Press } from "@/components/motion";

/* ---------- text ---------- */

type Variant = "display" | "title" | "heading" | "body" | "bodyStrong" | "small" | "smallStrong" | "eyebrow" | "caption";

const textStyles: Record<Variant, TextStyle> = {
  display: { fontFamily: fonts.display, fontSize: 34, lineHeight: 40, letterSpacing: -0.8, color: colors.ink },
  title: { fontFamily: fonts.display, fontSize: 26, lineHeight: 32, letterSpacing: -0.4, color: colors.ink },
  heading: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26, letterSpacing: -0.2, color: colors.ink },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.inkSoft },
  bodyStrong: { fontFamily: fonts.bodySemi, fontSize: 16, lineHeight: 22, color: colors.ink },
  small: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  smallStrong: { fontFamily: fonts.bodySemi, fontSize: 14, lineHeight: 20, color: colors.ink },
  eyebrow: { fontFamily: fonts.bodyBold, fontSize: 12, lineHeight: 16, letterSpacing: 1.2, textTransform: "uppercase", color: colors.crimson600 },
  caption: { fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 16, color: colors.muted },
};

export function T({ v = "body", color, style, ...rest }: TextProps & { v?: Variant; color?: string }) {
  return <Text maxFontSizeMultiplier={1.6} {...rest} style={[textStyles[v], color ? { color } : null, style]} />;
}

/* ---------- buttons ---------- */

type BtnKind = "primary" | "secondary" | "ghost" | "dark" | "danger" | "success";

const btn: Record<BtnKind, { bg: string; fg: string; border?: string; pressed: string }> = {
  primary: { bg: colors.crimson600, fg: "#fff", pressed: colors.crimson700 },
  secondary: { bg: colors.paper, fg: colors.ink, border: colors.line, pressed: colors.sand },
  ghost: { bg: "transparent", fg: colors.ink, pressed: colors.sand },
  dark: { bg: colors.ink, fg: "#fff", pressed: "#000" },
  danger: { bg: colors.crimson50, fg: colors.crimson700, pressed: colors.crimson100 },
  success: { bg: colors.leaf500, fg: "#fff", pressed: colors.leaf700 },
};

export type IconType = React.ComponentType<{ color?: string; size?: number; strokeWidth?: number }>;

export function Button({
  title,
  onPress,
  kind = "primary",
  icon: Icon,
  loading,
  disabled,
  size = "md",
  style,
  haptic = true,
  accessibilityLabel,
}: {
  title: string;
  onPress?: () => void;
  kind?: BtnKind;
  icon?: IconType;
  loading?: boolean;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  style?: StyleProp<ViewStyle>;
  haptic?: boolean;
  accessibilityLabel?: string;
}) {
  const c = btn[kind];
  const h = size === "lg" ? 56 : size === "sm" ? 40 : HIT;
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      hitSlop={size === "sm" ? 4 : 0}
      onPress={() => {
        if (haptic && Platform.OS !== "web") void Haptics.selectionAsync();
        onPress?.();
      }}
      style={({ pressed }) => [
        s.btn,
        {
          height: h,
          paddingHorizontal: size === "sm" ? 14 : 20,
          backgroundColor: pressed ? c.pressed : c.bg,
          borderColor: c.border ?? "transparent",
          opacity: off && !loading ? 0.45 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
        kind === "primary" && !off ? elevation.glow : null,
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={c.fg} size="small" /> : Icon ? <Icon color={c.fg} size={size === "sm" ? 16 : 18} strokeWidth={2.2} /> : null}
      <Text style={[s.btnText, { color: c.fg, fontSize: size === "sm" ? 14 : 16 }]} numberOfLines={1} maxFontSizeMultiplier={1.4}>
        {title}
      </Text>
    </Pressable>
  );
}

/** Round icon-only button (e.g. queue up/down). */
export function IconButton({
  icon: Icon,
  label,
  onPress,
  disabled,
  tone = "secondary",
  size = 40,
}: {
  icon: IconType;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: "secondary" | "primary" | "ghost";
  size?: number;
}) {
  const bg = tone === "primary" ? colors.crimson600 : tone === "ghost" ? "transparent" : colors.paper;
  const fg = tone === "primary" ? "#fff" : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [
        s.iconBtn,
        { width: size, height: size, backgroundColor: pressed ? colors.sand : bg, opacity: disabled ? 0.35 : 1 },
        tone === "secondary" && { borderWidth: 1, borderColor: colors.line },
      ]}
    >
      <Icon color={fg} size={18} strokeWidth={2.2} />
    </Pressable>
  );
}

/* ---------- surfaces ---------- */

export function Card({ children, style, padded = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; padded?: boolean }) {
  return <View style={[s.card, padded && { padding: space.lg }, style]}>{children}</View>;
}

export function PressableCard({ children, style, ...rest }: PressableProps & { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  return (
    <Press accessibilityRole="button" {...rest} style={[s.card, { padding: space.lg }, style]}>
      {children}
    </Press>
  );
}

export function Row({ children, gap = space.md, style }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: "row", alignItems: "center", gap }, style]}>{children}</View>;
}

/** Settings-style list row with an icon tile and a chevron. */
export function ListRow({
  icon: Icon,
  title,
  hint,
  onPress,
  tint = colors.crimson600,
  tileBg = colors.crimson50,
  right,
  last,
}: {
  icon: IconType;
  title: string;
  hint?: string;
  onPress?: () => void;
  tint?: string;
  tileBg?: string;
  right?: ReactNode;
  last?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [s.listRow, !last && s.listRowBorder, pressed && { backgroundColor: colors.sand }]}
    >
      <View style={[s.tile, { backgroundColor: tileBg }]}>
        <Icon color={tint} size={18} strokeWidth={2.2} />
      </View>
      <View style={{ flex: 1 }}>
        <T v="bodyStrong">{title}</T>
        {hint ? <T v="small">{hint}</T> : null}
      </View>
      {right ?? (onPress ? <ChevronRight color={colors.muted} size={18} /> : null)}
    </Pressable>
  );
}

export function Chip({ label, bg, fg, icon: Icon }: { label: string; bg: string; fg: string; icon?: IconType }) {
  return (
    <View style={[s.chip, { backgroundColor: bg }]}>
      {Icon ? <Icon color={fg} size={12} strokeWidth={2.5} /> : null}
      <Text style={[s.chipText, { color: fg }]} maxFontSizeMultiplier={1.3}>
        {label}
      </Text>
    </View>
  );
}

export function Banner({ tone = "error", children }: { tone?: "error" | "info" | "success"; children: ReactNode }) {
  const map = {
    error: { bg: colors.crimson50, fg: colors.crimson700, Icon: AlertCircle },
    info: { bg: colors.sand, fg: colors.inkSoft, Icon: Info },
    success: { bg: colors.leaf50, fg: colors.leaf700, Icon: CheckCircle2 },
  }[tone];
  return (
    <View style={[s.banner, { backgroundColor: map.bg }]} accessibilityRole={tone === "error" ? "alert" : undefined} accessibilityLiveRegion="polite">
      <map.Icon color={map.fg} size={18} />
      <Text style={[s.bannerText, { color: map.fg }]}>{children}</Text>
    </View>
  );
}

export function Skeleton({ height = 72, style }: { height?: number; style?: StyleProp<ViewStyle> }) {
  const [o] = useState(() => new Animated.Value(0.5));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(o, { toValue: 1, duration: 700, useNativeDriver: Platform.OS !== "web" }),
        Animated.timing(o, { toValue: 0.5, duration: 700, useNativeDriver: Platform.OS !== "web" }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [o]);
  return <Animated.View style={[{ height, borderRadius: radius.lg, backgroundColor: colors.sand, opacity: o }, style]} />;
}

export function Empty({ icon: Icon, title, body, action }: { icon: IconType; title: string; body?: string; action?: ReactNode }) {
  return (
    <View style={s.empty}>
      <View style={[s.tile, { width: 56, height: 56, borderRadius: 18, backgroundColor: colors.crimson50 }]}>
        <Icon color={colors.crimson600} size={26} />
      </View>
      <T v="heading" style={{ textAlign: "center" }}>
        {title}
      </T>
      {body ? (
        <T v="small" style={{ textAlign: "center", maxWidth: 300 }}>
          {body}
        </T>
      ) : null}
      {action}
    </View>
  );
}

/* ---------- forms ---------- */

export function Field({
  label,
  hint,
  error,
  optional,
  style,
  ref,
  ...rest
}: TextInputProps & { label: string; hint?: string; error?: string | null; optional?: boolean; ref?: Ref<ComponentRef<typeof TextInput>> }) {
  return (
    <View style={{ gap: 6 }}>
      <T v="smallStrong" color={colors.inkSoft}>
        {label}
        {optional ? <T v="small"> (optional)</T> : null}
      </T>
      <TextInput
        ref={ref}
        placeholderTextColor="#9aa29d"
        {...rest}
        accessibilityLabel={label}
        style={[s.input, error ? { borderColor: colors.crimson500 } : null, style]}
      />
      {error ? (
        <T v="small" color={colors.crimson700}>
          {error}
        </T>
      ) : hint ? (
        <T v="caption">{hint}</T>
      ) : null}
    </View>
  );
}

export function Segmented<K extends string>({
  value,
  onChange,
  options,
}: {
  value: K;
  onChange: (k: K) => void;
  options: readonly (readonly [K, string])[];
}) {
  return (
    <View style={s.seg} accessibilityRole="tablist">
      {options.map(([k, label]) => {
        const on = k === value;
        return (
          <Pressable
            key={k}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(k)}
            style={[s.segItem, on && s.segOn]}
          >
            <Text style={[s.segText, on && { color: colors.ink }]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ---------- screens ---------- */

/** Scrolling page body: warm background, comfortable gutters, pull-to-refresh, and native inset handling. */
export function Screen({
  children,
  onRefresh,
  refreshing = false,
  contentStyle,
  ...rest
}: ScrollViewProps & { onRefresh?: () => void; refreshing?: boolean; contentStyle?: StyleProp<ViewStyle> }) {
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentContainerStyle={[{ padding: space.xl, paddingBottom: 48, gap: space.xl, width: "100%", maxWidth: 720, alignSelf: "center" }, contentStyle]}
      refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.crimson600} colors={[colors.crimson600]} /> : undefined}
      {...rest}
    >
      {children}
    </ScrollView>
  );
}

export function SectionTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <Row style={{ justifyContent: "space-between", alignItems: "flex-end", marginBottom: -space.sm }}>
      <View style={{ flex: 1, gap: 2 }}>
        <T v="heading" accessibilityRole="header">
          {title}
        </T>
        {subtitle ? <T v="small">{subtitle}</T> : null}
      </View>
      {action}
    </Row>
  );
}

/** Big page title for tabs without the brand header. */
export function PageTitle({ eyebrow, title, right }: { eyebrow?: string; title: string; right?: ReactNode }) {
  return (
    <Row style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
      <View style={{ flex: 1, gap: 4 }}>
        {eyebrow ? <T v="eyebrow">{eyebrow}</T> : null}
        <T v="display" accessibilityRole="header">
          {title}
        </T>
      </View>
      {right}
    </Row>
  );
}

const s = StyleSheet.create({
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: radius.pill, borderWidth: 1 },
  btnText: { fontFamily: fonts.bodyBold, letterSpacing: 0.1 },
  iconBtn: { alignItems: "center", justifyContent: "center", borderRadius: radius.pill },
  card: { backgroundColor: colors.paper, borderRadius: radius.xl - 4, borderCurve: "continuous", borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(22,33,29,0.08)", ...elevation.card },
  listRow: { flexDirection: "row", alignItems: "center", gap: space.md, paddingHorizontal: space.lg, paddingVertical: 14, minHeight: 64 },
  listRowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  tile: { width: 40, height: 40, borderRadius: 13, borderCurve: "continuous", alignItems: "center", justifyContent: "center" },
  chip: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, alignSelf: "flex-start" },
  chipText: { fontFamily: fonts.bodyBold, fontSize: 12 },
  banner: { flexDirection: "row", gap: 10, padding: 14, borderRadius: radius.md, alignItems: "flex-start" },
  bannerText: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20 },
  empty: { alignItems: "center", gap: 10, paddingVertical: 36, paddingHorizontal: 20 },
  input: {
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.paper,
    paddingHorizontal: 16,
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.ink,
  },
  seg: { flexDirection: "row", backgroundColor: colors.sand, borderRadius: radius.pill, padding: 4 },
  segItem: { flex: 1, minHeight: 40, alignItems: "center", justifyContent: "center", borderRadius: radius.pill, paddingHorizontal: 8 },
  segOn: { backgroundColor: colors.paper, ...elevation.card },
  segText: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.muted },
});
