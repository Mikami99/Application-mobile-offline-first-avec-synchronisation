import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useNetworkState } from "expo-network";
import { useSQLiteContext } from "expo-sqlite";

import { AppIcon, type AppIconName } from "@/components/app-icon";
import { ActionButton } from "@/components/action-button";
import { ObservationCard } from "@/components/observation-card";
import { NetworkNotice } from "@/components/network-notice";
import type { Observation } from "@/domain/observation";
import {
  countObservations,
  getLastSyncedAt,
  listObservations,
} from "@/storage/database";
import { palette, radius, space } from "@/theme";
import { subscribeToSyncChanges } from "@/sync/events";

type Summary = Awaited<ReturnType<typeof countObservations>>;

function Metric({
  label,
  value,
  tone,
  icon,
}: {
  label: string;
  value: number;
  tone: "green" | "amber" | "coral";
  icon: AppIconName;
}) {
  const colors = {
    green: { background: palette.mint, foreground: palette.forest },
    amber: { background: palette.amberSoft, foreground: palette.amber },
    coral: { background: palette.coralSoft, foreground: palette.coral },
  }[tone];
  return (
    <View style={styles.metric}>
      <View style={[styles.metricIcon, { backgroundColor: colors.background }]}>
        <AppIcon name={icon} color={colors.foreground} size={17} />
      </View>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function LoadingState() {
  return (
    <View style={styles.centeredState}>
      <ActivityIndicator color={palette.forest} />
      <Text style={styles.mutedText}>Chargement des fiches locales…</Text>
    </View>
  );
}

export default function DashboardScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const network = useNetworkState();
  const hasLoaded = useRef(false);
  const [records, setRecords] = useState<Observation[]>([]);
  const [summary, setSummary] = useState<Summary>({
    total: 0,
    synced: 0,
    pending: 0,
    conflicts: 0,
  });
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!hasLoaded.current) setLoading(true);
    try {
      const [nextRecords, nextSummary, nextLastSync] = await Promise.all([
        listObservations(db),
        countObservations(db),
        getLastSyncedAt(db),
      ]);
      setRecords(nextRecords);
      setSummary(nextSummary);
      setLastSyncedAt(nextLastSync);
      setError(null);
      hasLoaded.current = true;
    } catch {
      setError("Les données locales n’ont pas pu être chargées.");
    } finally {
      setLoading(false);
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );
  useEffect(() => subscribeToSyncChanges(() => void refresh()), [refresh]);

  const categoryCounts = ["Santé", "Eau", "Éducation", "Autre"].map((category) => ({
    category,
    total: records.filter((record) => record.category === category).length,
  }));
  const maxCategoryCount = Math.max(1, ...categoryCounts.map((item) => item.total));
  const recentRecords = records.slice(0, 2);

  if (loading && !hasLoaded.current) return <LoadingState />;
  if (error && !hasLoaded.current) {
    return (
      <View style={styles.centeredState}>
        <Text style={styles.errorTitle}>{error}</Text>
        <ActionButton title="Réessayer" onPress={() => void refresh()} />
      </View>
    );
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.page}
    >
      <NetworkNotice connected={network.isConnected} />
      {error ? <Text style={styles.errorInline}>{error}</Text> : null}

      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <View>
            <Text style={styles.heroEyebrow}>COLLECTE TERRAIN</Text>
            <Text style={styles.heroGreeting}>Bonjour, équipe</Text>
          </View>
          <View style={styles.heroMark}>
            <AppIcon name="leaf" color={palette.lime} size={21} />
          </View>
        </View>
        <View style={styles.heroRule} />
        <View style={styles.heroBottom}>
          <View>
            <Text style={styles.heroNumber}>{summary.total}</Text>
            <Text style={styles.heroCaption}>fiches de terrain</Text>
          </View>
          <View style={styles.heroSync}>
            <AppIcon name="clock" color={palette.lime} size={14} />
            <Text style={styles.heroSyncText}>
              {lastSyncedAt
                ? "Sync. " +
                  new Intl.DateTimeFormat("fr-FR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  }).format(new Date(lastSyncedAt))
                : "Première synchro"}
            </Text>
          </View>
        </View>
        <View style={styles.heroDecoration} />
      </View>

      <ActionButton
        title="Créer une nouvelle fiche"
        onPress={() => router.push("/collect")}
      />

      <View style={styles.metricGrid}>
        <Metric
          label="Synchronisées"
          value={summary.synced}
          tone="green"
          icon="check"
        />
        <Metric
          label="En attente"
          value={summary.pending}
          tone="amber"
          icon="upload"
        />
        <Metric
          label="À arbitrer"
          value={summary.conflicts}
          tone="coral"
          icon="warning"
        />
        <Metric
          label="Total terrain"
          value={summary.total}
          tone="green"
          icon="location"
        />
      </View>

      <View style={styles.sectionHeading}>
        <View>
          <Text style={styles.sectionTitle}>Consolidation</Text>
          <Text style={styles.sectionSubtitle}>Répartition des enquêtes locales</Text>
        </View>
        <Text style={styles.totalPill}>{summary.total} au total</Text>
      </View>
      <View style={styles.breakdown}>
        {categoryCounts.map((item) => (
          <View key={item.category} style={styles.categoryRow}>
            <View style={styles.categoryHeader}>
              <Text style={styles.categoryName}>{item.category}</Text>
              <Text style={styles.categoryCount}>{item.total}</Text>
            </View>
            <View style={styles.track}>
              <View
                style={[
                  styles.bar,
                  { width: (item.total / maxCategoryCount) * 100 + "%" },
                ]}
              />
            </View>
          </View>
        ))}
      </View>

      <View style={styles.sectionHeading}>
        <View>
          <Text style={styles.sectionTitle}>Dernières fiches</Text>
          <Text style={styles.sectionSubtitle}>Enregistrées sur cet appareil</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voir toutes les fiches"
          onPress={() => router.push("/(tabs)/records")}
          style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
        >
          <Text style={styles.linkText}>Tout voir</Text>
        </Pressable>
      </View>
      {recentRecords.length ? (
        <View style={{ gap: space.sm }}>
          {recentRecords.map((record) => (
            <ObservationCard
              key={record.id}
              observation={record}
              onPress={() =>
                router.push({ pathname: "/record/[id]", params: { id: record.id } })
              }
            />
          ))}
        </View>
      ) : (
        <View style={styles.emptyBlock}>
          <Text style={styles.emptyTitle}>Aucune enquête pour le moment</Text>
          <Text style={styles.mutedText}>
            Crée une première fiche. Elle restera disponible sans réseau.
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: space.md, paddingBottom: 38, gap: space.lg },
  centeredState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: space.md,
    padding: space.xl,
  },
  mutedText: { color: palette.muted, fontSize: 14, lineHeight: 21, textAlign: "center" },
  errorTitle: { color: palette.coral, fontSize: 15, textAlign: "center" },
  errorInline: { color: palette.coral, fontSize: 13 },
  hero: {
    minHeight: 192,
    overflow: "hidden",
    padding: space.lg,
    borderRadius: radius.lg,
    borderCurve: "continuous",
    backgroundColor: palette.forestDeep,
    gap: space.md,
  },
  heroTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  heroEyebrow: { color: "#BFD8C6", fontSize: 10, fontWeight: "800", letterSpacing: 1.5 },
  heroGreeting: { color: palette.white, fontSize: 23, fontWeight: "700", marginTop: 5 },
  heroMark: {
    width: 42,
    height: 42,
    borderRadius: radius.capsule,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroRule: { height: 1, backgroundColor: "rgba(255,255,255,0.17)" },
  heroBottom: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  heroNumber: { color: palette.white, fontSize: 34, fontWeight: "700", fontVariant: ["tabular-nums"] },
  heroCaption: { color: "#D3E3D7", fontSize: 13, marginTop: 1 },
  heroSync: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: radius.capsule,
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingHorizontal: space.sm,
    paddingVertical: 7,
  },
  heroSyncText: { color: palette.white, fontSize: 11, fontWeight: "600" },
  heroDecoration: {
    position: "absolute",
    bottom: -44,
    right: 78,
    width: 110,
    height: 110,
    borderRadius: radius.capsule,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
  },
  metricGrid: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  metric: {
    width: "48%",
    minHeight: 108,
    flexGrow: 1,
    padding: space.md,
    gap: 5,
    borderRadius: radius.md,
    borderCurve: "continuous",
    backgroundColor: palette.white,
    borderWidth: 1,
    borderColor: palette.line,
  },
  metricIcon: {
    width: 30,
    height: 30,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  metricValue: { color: palette.ink, fontSize: 21, fontWeight: "700", fontVariant: ["tabular-nums"] },
  metricLabel: { color: palette.muted, fontSize: 12 },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
  },
  sectionTitle: { color: palette.ink, fontSize: 18, fontWeight: "700" },
  sectionSubtitle: { color: palette.muted, fontSize: 12, marginTop: 3 },
  totalPill: {
    color: palette.forest,
    backgroundColor: palette.mint,
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.capsule,
    overflow: "hidden",
  },
  breakdown: {
    padding: space.md,
    gap: space.md,
    backgroundColor: palette.white,
    borderRadius: radius.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: palette.line,
  },
  categoryRow: { gap: 7 },
  categoryHeader: { flexDirection: "row", justifyContent: "space-between" },
  categoryName: { color: palette.ink, fontSize: 13 },
  categoryCount: { color: palette.muted, fontSize: 12, fontWeight: "700" },
  track: { height: 7, overflow: "hidden", borderRadius: radius.capsule, backgroundColor: palette.paper },
  bar: { height: "100%", borderRadius: radius.capsule, backgroundColor: palette.forest },
  linkText: { color: palette.forest, fontSize: 13, fontWeight: "700" },
  emptyBlock: {
    padding: space.lg,
    gap: space.xs,
    alignItems: "center",
    borderRadius: radius.md,
    backgroundColor: palette.white,
    borderWidth: 1,
    borderColor: palette.line,
  },
  emptyTitle: { color: palette.ink, fontSize: 15, fontWeight: "700" },
});
