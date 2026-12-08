import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { useNetworkState } from "expo-network";
import { useSQLiteContext } from "expo-sqlite";

import { AppIcon } from "@/components/app-icon";
import { ActionButton } from "@/components/action-button";
import { NetworkNotice } from "@/components/network-notice";
import { StatusBadge } from "@/components/status-badge";
import type { Observation } from "@/domain/observation";
import { checkServer } from "@/sync/api";
import {
  getLastSyncedAt,
  listObservations,
} from "@/storage/database";
import { prepareDemoConflict, resolveConflict, synchronize } from "@/sync/synchronize";
import { palette, radius, space } from "@/theme";
import { subscribeToSyncChanges } from "@/sync/events";

function VersionPanel({
  title,
  record,
  remote = false,
}: {
  title: string;
  record: Pick<Observation, "title" | "locality" | "category" | "notes">;
  remote?: boolean;
}) {
  return (
    <View
      style={{
        flex: 1,
        minWidth: 145,
        padding: space.md,
        gap: space.xs,
        borderRadius: radius.sm,
        borderCurve: "continuous",
        borderWidth: 1,
        borderColor: remote ? "#D5E1E9" : "#E5DBC1",
        backgroundColor: remote ? palette.blueSoft : "#FBF6EA",
      }}
    >
      <Text
        style={{
          color: remote ? palette.blue : palette.amber,
          fontSize: 10,
          fontWeight: "800",
          letterSpacing: 0.8,
          textTransform: "uppercase",
        }}
      >
        {title}
      </Text>
      <Text style={{ color: palette.ink, fontSize: 14, fontWeight: "700" }}>
        {record.title}
      </Text>
      <Text style={{ color: palette.muted, fontSize: 12 }}>
        {record.locality} · {record.category}
      </Text>
      <Text style={{ color: palette.ink, fontSize: 12, lineHeight: 18 }}>
        {record.notes || "Aucune note."}
      </Text>
    </View>
  );
}

export default function SyncScreen() {
  const db = useSQLiteContext();
  const network = useNetworkState();
  const [records, setRecords] = useState<Observation[]>([]);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [serverReachable, setServerReachable] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [nextRecords, nextLastSync] = await Promise.all([
        listObservations(db),
        getLastSyncedAt(db),
      ]);
      setRecords(nextRecords);
      setLastSyncedAt(nextLastSync);
      setError(null);
      try {
        await checkServer();
        setServerReachable(true);
      } catch {
        setServerReachable(false);
      }
    } catch {
      setError("Impossible de lire l’état local de synchronisation.");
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

  async function runSync() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const result = await synchronize(db);
      setMessage(
        result.conflicts
          ? result.conflicts + " conflit à arbitrer."
          : "Synchronisation terminée. " +
              result.pushed +
              " envoi(s), " +
              result.pulled +
              " réception(s).",
      );
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "La synchronisation a échoué.");
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function runDemo() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const result = await prepareDemoConflict(db);
      setMessage(
        result.conflicts
          ? "Conflit de démonstration créé. Compare les deux versions ci-dessous."
          : "Démonstration préparée. Relance la synchro si le conflit n’apparaît pas.",
      );
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "La démonstration a échoué.");
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function chooseVersion(record: Observation, strategy: "local" | "remote") {
    setResolvingId(record.id);
    setError(null);
    setMessage(null);
    try {
      await resolveConflict(db, record, strategy);
      setMessage(
        strategy === "local"
          ? "Ta version a été conservée et transmise au serveur."
          : "La version du serveur a été conservée.",
      );
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Le conflit n’a pas été résolu.");
      await refresh();
    } finally {
      setResolvingId(null);
    }
  }

  const pendingCount = records.filter((record) => record.syncStatus === "pending").length;
  const conflicts = records.filter(
    (record) =>
      record.syncStatus === "conflict" &&
      record.conflictLocal !== null &&
      record.conflictRemote !== null,
  );

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: space.sm }}>
        <ActivityIndicator color={palette.forest} />
        <Text style={{ color: palette.muted, fontSize: 13 }}>Lecture de l’état local…</Text>
      </View>
    );
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ padding: space.md, paddingBottom: 40, gap: space.lg }}
    >
      <NetworkNotice connected={network.isConnected} />

      <View style={{ gap: 6 }}>
        <Text style={{ color: palette.ink, fontSize: 23, fontWeight: "700" }}>
          Centre de synchronisation
        </Text>
        <Text style={{ color: palette.muted, fontSize: 13, lineHeight: 20 }}>
          Les fiches sont d’abord enregistrées sur cet appareil. Le serveur les reçoit
          quand la connexion revient.
        </Text>
      </View>

      <View
        style={{
          padding: space.md,
          gap: space.md,
          borderRadius: radius.md,
          borderCurve: "continuous",
          backgroundColor: palette.white,
          borderWidth: 1,
          borderColor: palette.line,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
          <View
            style={{
              width: 42,
              height: 42,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: radius.sm,
              backgroundColor: serverReachable ? palette.mint : palette.paper,
            }}
          >
            <AppIcon
              name={serverReachable ? "cloudOn" : "cloudOff"}
              color={serverReachable ? palette.forest : palette.muted}
              size={19}
            />
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={{ color: palette.ink, fontSize: 15, fontWeight: "700" }}>
              {serverReachable ? "Serveur prêt" : "Serveur indisponible"}
            </Text>
            <Text style={{ color: palette.muted, fontSize: 12 }}>
              {pendingCount} fiche{pendingCount === 1 ? "" : "s"} en attente
            </Text>
          </View>
          <Text style={{ color: palette.muted, fontSize: 11 }}>
            {lastSyncedAt
              ? new Intl.DateTimeFormat("fr-FR", {
                  hour: "2-digit",
                  minute: "2-digit",
                }).format(new Date(lastSyncedAt))
              : "Jamais"}
          </Text>
        </View>
        <ActionButton
          title={busy ? "Synchronisation…" : "Synchroniser maintenant"}
          onPress={() => void runSync()}
          loading={busy}
          disabled={busy || network.isConnected === false}
        />
        <ActionButton
          title="Préparer un conflit de démonstration"
          onPress={() => void runDemo()}
          tone="outline"
          disabled={busy || network.isConnected === false || serverReachable === false}
        />
      </View>

      {message ? (
        <View
          style={{
            padding: space.md,
            borderRadius: radius.sm,
            backgroundColor: palette.mint,
          }}
        >
          <Text style={{ color: palette.forest, fontSize: 13, lineHeight: 19 }}>
            {message}
          </Text>
        </View>
      ) : null}
      {error ? (
        <View
          style={{
            padding: space.md,
            borderRadius: radius.sm,
            backgroundColor: palette.coralSoft,
          }}
        >
          <Text style={{ color: palette.coral, fontSize: 13, lineHeight: 19 }}>
            {error}
          </Text>
        </View>
      ) : null}

      <View style={{ gap: space.sm }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View>
            <Text style={{ color: palette.ink, fontSize: 18, fontWeight: "700" }}>
              Arbitrage
            </Text>
            <Text style={{ color: palette.muted, fontSize: 12, marginTop: 3 }}>
              Choisis quelle version conserver
            </Text>
          </View>
          <StatusBadge status={conflicts.length ? "conflict" : "synced"} />
        </View>
        {conflicts.length === 0 ? (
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
            <Text style={{ color: palette.ink, fontSize: 14, fontWeight: "700" }}>
              Aucun conflit à résoudre
            </Text>
            <Text style={{ color: palette.muted, fontSize: 13, lineHeight: 20 }}>
              Si deux personnes modifient la même fiche, les deux versions s’affichent
              ici avant toute décision.
            </Text>
          </View>
        ) : (
          conflicts.map((record) => (
            <View
              key={record.id}
              style={{
                padding: space.md,
                gap: space.md,
                borderRadius: radius.md,
                borderCurve: "continuous",
                backgroundColor: palette.white,
                borderWidth: 1,
                borderColor: "#EBD4CD",
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Text style={{ color: palette.ink, fontSize: 15, fontWeight: "700", flex: 1 }}>
                  {record.title}
                </Text>
                <Text style={{ color: palette.coral, fontSize: 10, fontWeight: "700" }}>
                  Rév. {record.baseRevision} → {record.conflictRevision}
                </Text>
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.xs }}>
                {record.conflictLocal ? (
                  <VersionPanel title="Version locale" record={record.conflictLocal} />
                ) : null}
                {record.conflictRemote ? (
                  <VersionPanel
                    title="Version serveur"
                    record={record.conflictRemote}
                    remote
                  />
                ) : null}
              </View>
              <ActionButton
                title={resolvingId === record.id ? "Application…" : "Garder ma version"}
                onPress={() => void chooseVersion(record, "local")}
                loading={resolvingId === record.id}
                disabled={busy || resolvingId !== null}
              />
              <ActionButton
                title="Garder la version serveur"
                onPress={() => void chooseVersion(record, "remote")}
                tone="outline"
                disabled={busy || resolvingId !== null}
              />
            </View>
          ))
        )}
      </View>

      <Text style={{ color: palette.faint, fontSize: 11, lineHeight: 17 }}>
        La démo utilise une révision de base. Si elle diffère de la révision serveur,
        l’envoi est suspendu et les deux versions sont présentées.
      </Text>
    </ScrollView>
  );
}
