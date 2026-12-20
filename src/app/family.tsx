import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { ChevronRight, Plus, Users } from "lucide-react-native";
import { Avatar } from "@/components/brand";
import { Banner, Button, Card, Empty, PressableCard, Row, Screen, Skeleton, T } from "@/components/ui";
import { ApiError, endpoints, type Patient } from "@/lib/api";
import { colors } from "@/lib/theme";
import { View } from "react-native";

export default function Family() {
  const [patients, setPatients] = useState<Patient[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      endpoints
        .patients()
        .then(setPatients)
        .catch((e) => setError(e instanceof ApiError ? e.message : "Could not load family members."));
    }, []),
  );

  return (
    <Screen>
      <T v="body">People you book visits for. Tap someone to edit their details.</T>
      {error ? <Banner>{error}</Banner> : null}
      {!patients ? (
        <Skeleton height={150} />
      ) : patients.length === 0 ? (
        <Card>
          <Empty icon={Users} title="No one added yet" body="Add yourself or a family member once, then booking is one tap." />
        </Card>
      ) : (
        <View style={{ gap: 10 }}>
          {patients.map((p) => (
            <PressableCard key={p.id} onPress={() => router.push({ pathname: "/patient", params: { id: p.id } })} accessibilityLabel={`Edit ${p.name}`}>
              <Row>
                <Avatar name={p.name} size={44} bg={colors.saffron100} fg={colors.saffron700} />
                <View style={{ flex: 1 }}>
                  <T v="bodyStrong">{p.name}</T>
                  <T v="small">{[p.age != null ? `${p.age} yrs` : null, p.phone].filter(Boolean).join(" · ") || "Saved patient"}</T>
                </View>
                <ChevronRight color={colors.muted} size={18} />
              </Row>
            </PressableCard>
          ))}
        </View>
      )}
      <Button title="Add family member" icon={Plus} onPress={() => router.push("/patient")} />
    </Screen>
  );
}
