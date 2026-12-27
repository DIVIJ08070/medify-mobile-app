import Svg, { Path, Rect } from "react-native-svg";
import { Text, View } from "react-native";
import { initials } from "@/lib/format";
import { site } from "@/lib/site";
import { colors, fonts } from "@/lib/theme";

/** Mark + Gujarati name. `light` is for crimson or photo backgrounds. */
export function Logo({ size = 40, light = false }: { size?: number; light?: boolean }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }} accessible accessibilityLabel={site.name}>
      {light ? (
        <View style={{ width: size + 8, height: size + 8, borderRadius: (size + 8) / 2, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" }}>
          <LogoMark size={size * 0.82} />
        </View>
      ) : (
        <LogoMark size={size} />
      )}
      <View>
        <Text style={{ fontFamily: fonts.gujarati, fontSize: size * 0.5, lineHeight: size * 0.62, color: light ? "#fff" : colors.crimson600 }}>{site.nameGujarati}</Text>
        <Text style={{ fontFamily: fonts.bodyBold, fontSize: 9.5, letterSpacing: 1.6, color: light ? "rgba(255,255,255,0.82)" : colors.inkSoft }}>HEALTH CARE HOSPITAL</Text>
      </View>
    </View>
  );
}

export function Avatar({
  name,
  size = 40,
  bg = colors.crimson50,
  fg = colors.crimson700,
  ring,
}: {
  name: string;
  size?: number;
  bg?: string;
  fg?: string;
  /** Draws a white ring, for avatars on coloured headers. */
  ring?: boolean;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: bg,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: ring ? 3 : 0,
        borderColor: "rgba(255,255,255,0.9)",
      }}
    >
      <Text style={{ fontFamily: fonts.bodyBold, fontSize: size * 0.36, color: fg }}>{initials(name || "?") || "?"}</Text>
    </View>
  );
}

/** The hospital mark (same drawing as the website icon). `mono` draws it in one colour, e.g. as a watermark. */
export function LogoMark({ size = 40, mono }: { size?: number; mono?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Path d="M8 24c0 9 7 16 16 16" fill="none" stroke={mono ?? colors.saffron500} strokeWidth={4.5} strokeLinecap="round" />
      <Path d="M40 24c0 9-7 16-16 16" fill="none" stroke={mono ?? colors.leaf500} strokeWidth={4.5} strokeLinecap="round" />
      <Rect x={20} y={13} width={8} height={22} rx={1.6} fill={mono ?? colors.crimson500} />
      <Rect x={13} y={20} width={22} height={8} rx={1.6} fill={mono ?? colors.crimson500} />
    </Svg>
  );
}
