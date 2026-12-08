import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";

import { AppIcon } from "@/components/app-icon";
import { ActionButton } from "@/components/action-button";
import { ObservationCard } from "@/components/observation-card";
import type { Observation, SyncStatus } from "@/domain/observation";
import { listObservations } from "@/storage/database";
import { palette, radius, space } from "@/theme";
import { subscribeToSyncChanges } from "@/sync/events";

type Filter = "all" | SyncStatus;

const filters: Array<{ key: Filter; label: string }> = [
  { key: "all", label: "Toutes" },
  { key: "pending", label: "En attente" },
  { key: "conflict", label: "Conflits" },
  { key: "synced", label: "Synchronisées" },
];

export default function RecordsScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [records, setRecords] = useState<Observation[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setRecords(await listObservations(db));
      setError(null);
    } catch {
      setError("Les fiches locales n’ont pas pu être chargées.");
    } finally {
      setLoading(false);
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void refresh();
    }, [refresh]),
  );
  useEffect(() => subscribeToSyncChanges(() => void refresh()), [refresh]);

  const visibleRecords =
    filter === "all" ? records : records.filter((record) => record.syncStatus === filter);
  const listHeader = (
    <View style={{ gap: space.md, paddingBottom: space.md }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: palette.ink, fontSize: 23, fontWeight: "700" }}>
            Carnet de terrain
          </Text>
          <Text style={{ color: palette.muted, fontSize: 13, marginTop: 4 }}>
            {records.length} fiche{records.length > 1 ? "s" : ""} enregistrée
            {records.length > 1 ? "s" : ""} sur l’appareil
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Créer une fiche"
          onPress={() => router.push("/collect")}
          style={({ pressed }) => ({
            width: 44,
            height: 44,
            alignItems: "center",
            justifyContent: "center",
            borderRadius: radius.capsule,
            backgroundColor: palette.forest,
            opacity: pressed ? 0.8 : 1,
          })}
        >
          <AppIcon name="plus" color={palette.white} size={20} />
        </Pressable>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {filters.map((item) => {
          const selected = item.key === filter;
          return (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setFilter(item.key)}
              style={({ pressed }) => ({
                paddingHorizontal: 13,
                paddingVertical: 9,
                borderRadius: radius.capsule,
                borderCurve: "continuous",
                backgroundColor: selected ? palette.forest : palette.white,
                borderWidth: selected ? 0 : 1,
                borderColor: palette.line,
                opacity: pressed ? 0.75 : 1,
              })}
            >
              <Text style={{ color: selected ? palette.white : palette.muted, fontSize: 12, fontWeight: "700" }}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: space.sm }}>
        <ActivityIndicator color={palette.forest} />
        <Text style={{ color: palette.muted, fontSize: 13 }}>Ouverture du carnet local…</Text>
      </View>
    );
  }
  if (error && records.length === 0) {
    return (
      <View style={{ flex: 1, padding: space.xl, alignItems: "center", justifyContent: "center", gap: space.md }}>
        <Text style={{ color: palette.coral, textAlign: "center" }}>{error}</Text>
        <ActionButton title="Réessayer" onPress={() => void refresh()} />
      </View>
    );
  }

  return (
    <FlatList
      data={visibleRecords}
      keyExtractor={(item) => item.id}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ padding: space.md, paddingBottom: 34, flexGrow: 1 }}
      ItemSeparatorComponent={() => <View style={{ height: space.sm }} />}
      ListHeaderComponent={listHeader}
      ListEmptyComponent={
        <View
          style={{
            flex: 1,
            minHeight: 220,
            alignItems: "center",
            justifyContent: "center",
            gap: space.sm,
            padding: space.lg,
            borderRadius: radius.md,
            backgroundColor: palette.white,
            borderWidth: 1,
            borderColor: palette.line,
          }}
        >
          <AppIcon name="tray" color={palette.faint} size={28} />
          <Text style={{ color: palette.ink, fontSize: 15, fontWeight: "700" }}>
            {filter === "all" ? "Le carnet est encore vide" : "Aucune fiche dans ce filtre"}
          </Text>
          <Text style={{ color: palette.muted, fontSize: 13, textAlign: "center", lineHeight: 20 }}>
            {filter === "all"
              ? "Ajoute une enquête. Elle sera conservée localement, même sans réseau."
              : "Choisis un autre statut pour consulter les autres fiches."}
          </Text>
          {filter === "all" ? (
            <ActionButton title="Nouvelle fiche" onPress={() => router.push("/collect")} />
          ) : null}
        </View>
      }
      renderItem={({ item }) => (
        <ObservationCard
          observation={item}
          onPress={() => router.push({ pathname: "/record/[id]", params: { id: item.id } })}
        />
      )}
      keyboardShouldPersistTaps="handled"
    />
  );
}
