import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LogoMark } from "@/components/brand";
import { gradients } from "@/lib/theme";

/**
 * The crimson brand header used at the top of the main tabs. It runs under the status bar,
 * carries a faint oversized hospital mark, and leaves room at the bottom (`overlap`) for a
 * card to float over its edge.
 */
export function BrandHeader({ children, overlap = 0, style }: { children: ReactNode; overlap?: number; style?: StyleProp<ViewStyle> }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { paddingTop: insets.top + 14, paddingBottom: 28 + overlap }, style]}>
      <LinearGradient colors={gradients.crimson} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={styles.mark} pointerEvents="none">
        <LogoMark size={300} mono="rgba(255,255,255,0.07)" />
      </View>
      <View style={styles.inner}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: "hidden", borderBottomLeftRadius: 32, borderBottomRightRadius: 32, borderCurve: "continuous" },
  mark: { position: "absolute", right: -90, top: -40 },
  inner: { paddingHorizontal: 20, gap: 18, width: "100%", maxWidth: 720, alignSelf: "center" },
});
