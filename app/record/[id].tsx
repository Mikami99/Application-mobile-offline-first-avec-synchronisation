import { useCallback, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";

import { AppIcon } from "@/components/app-icon";
import { ActionButton } from "@/components/action-button";
import { StatusBadge } from "@/components/status-badge";
import type { Observation } from "@/domain/observation";
import { getObservation } from "@/storage/database";
import { palette, radius, space } from "@/theme";

export default function RecordDetailScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const [record, setRecord] = useState<Observation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const nextRecord = await getObservation(db, id);
      setRecord(nextRecord);
      setError(nextRecord ? null : "Cette fiche n’existe plus sur l’appareil.");
    } catch {
      setError("La fiche n’a pas pu être chargée.");
    } finally {
      setLoading(false);
    }
  }, [db, id]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void refresh();
    }, [refresh]),
  );

  return (
    <>
      <Stack.Screen options={{ title: record?.title ?? "Fiche terrain" }} />
      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: space.sm }}>
          <ActivityIndicator color={palette.forest} />
          <Text style={{ color: palette.muted }}>Ouverture de la fiche…</Text>
        </View>
      ) : !record ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: space.xl, gap: space.md }}>
          <Text style={{ color: palette.coral, textAlign: "center" }}>{error}</Text>
          <ActionButton title="Retour au carnet" onPress={() => router.back()} />
        </View>
      ) : (
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={{ padding: space.md, paddingBottom: space.xxl, gap: space.md }}
        >
          <View
            style={{
              padding: space.lg,
              gap: space.md,
              borderRadius: radius.lg,
              borderCurve: "continuous",
              backgroundColor: palette.forestDeep,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <View
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: radius.sm,
                  backgroundColor: "rgba(255,255,255,0.12)",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <AppIcon name="location" color={palette.lime} size={22} />
              </View>
              <StatusBadge status={record.syncStatus} />
            </View>
            <View style={{ gap: 6 }}>
              <Text style={{ color: palette.white, fontSize: 22, fontWeight: "700" }}>
                {record.title}
              </Text>
              <Text style={{ color: "#D3E3D7", fontSize: 14 }}>
                {record.locality} · {record.category}
              </Text>
            </View>
          </View>

          <View
            style={{
              padding: space.lg,
              gap: space.sm,
              borderRadius: radius.md,
              backgroundColor: palette.white,
              borderWidth: 1,
              borderColor: palette.line,
            }}
          >
            <Text style={{ color: palette.forest, fontSize: 11, fontWeight: "800", letterSpacing: 0.8 }}>
              OBSERVATIONS
            </Text>
            <Text style={{ color: palette.ink, fontSize: 15, lineHeight: 23 }}>
              {record.notes || "Aucune observation n’a été ajoutée à cette fiche."}
            </Text>
          </View>

          <View
            style={{
              padding: space.md,
              gap: space.sm,
              borderRadius: radius.md,
              backgroundColor: palette.white,
              borderWidth: 1,
              borderColor: palette.line,
            }}
          >
            <Text style={{ color: palette.ink, fontSize: 14, fontWeight: "700" }}>
              Historique local
            </Text>
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: space.md }}>
              <Text style={{ color: palette.muted, fontSize: 12 }}>Créée</Text>
              <Text style={{ color: palette.ink, fontSize: 12 }}>
                {new Intl.DateTimeFormat("fr-FR", {
                  dateStyle: "medium",
                  timeStyle: "short",
                }).format(new Date(record.createdAt))}
              </Text>
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: space.md }}>
              <Text style={{ color: palette.muted, fontSize: 12 }}>Révision serveur</Text>
              <Text style={{ color: palette.ink, fontSize: 12 }}>v{record.revision}</Text>
            </View>
          </View>

          {record.syncStatus === "conflict" ? (
            <ActionButton
              title="Résoudre le conflit"
              onPress={() => router.push("/(tabs)/sync")}
              tone="secondary"
            />
          ) : (
            <ActionButton
              title="Modifier cette fiche"
              onPress={() =>
                router.push({ pathname: "/collect", params: { id: record.id } })
              }
              tone="secondary"
            />
          )}
        </ScrollView>
      )}
    </>
  );
}
