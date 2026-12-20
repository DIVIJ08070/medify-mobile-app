import { ScrollView, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CalendarPlus, Check, SearchX } from "lucide-react-native";
import { Button, Card, Empty, Row, T } from "@/components/ui";
import { services } from "@/lib/site";
import { colors, radius, space } from "@/lib/theme";

export default function ServiceScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const insets = useSafeAreaInsets();
  const service = services.find((s) => s.slug === slug);

  if (!service) {
    return (
      <View style={{ flex: 1, padding: space.xl }}>
        <Empty icon={SearchX} title="Service not found" action={<Button title="Go home" onPress={() => router.replace("/")} />} />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ padding: space.xl, gap: space.xl, paddingBottom: insets.bottom + 32, width: "100%", maxWidth: 720, alignSelf: "center" }}
    >
      <Stack.Screen options={{ title: service.title }} />
      <Image source={service.image} style={styles.photo} contentFit="cover" transition={200} accessibilityLabel={service.title} />
      <View style={{ gap: 8 }}>
        <T v="eyebrow">Our services</T>
        <T v="title" accessibilityRole="header">
          {service.title}
        </T>
        <T v="body">{service.body}</T>
      </View>
      <Card style={{ gap: 12 }}>
        {service.points.map((p) => (
          <Row key={p} gap={10}>
            <View style={styles.tick}>
              <Check color={colors.leaf700} size={14} strokeWidth={3} />
            </View>
            <T v="bodyStrong" style={{ flex: 1 }}>
              {p}
            </T>
          </Row>
        ))}
      </Card>
      <Button title="Book an OPD visit" icon={CalendarPlus} size="lg" onPress={() => router.push("/book")} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  photo: { height: 240, borderRadius: radius.xl },
  tick: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.leaf50, alignItems: "center", justifyContent: "center" },
});
