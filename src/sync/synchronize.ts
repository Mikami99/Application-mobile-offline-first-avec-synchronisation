import type { SQLiteDatabase } from "expo-sqlite";

import type {
  Observation,
  ObservationPayload,
} from "@/domain/observation";
import {
  applyRemoteObservation,
  getObservation,
  getPendingObservations,
  keepEditedObservationPending,
  listObservations,
  markConflict,
  saveObservation,
  setLastSyncedAt,
} from "@/storage/database";
import {
  createDemoConflict,
  pullObservations,
  pushObservations,
  resolveOnServer,
} from "@/sync/api";
import { publishSyncChange } from "@/sync/events";

export type SyncSummary = {
  pushed: number;
  pulled: number;
  conflicts: number;
  lastSyncedAt: string;
};

function payloadOf(record: Observation): ObservationPayload {
  return {
    title: record.title,
    locality: record.locality,
    category: record.category,
    notes: record.notes,
  };
}

let inFlight: Promise<SyncSummary> | null = null;

export async function synchronize(db: SQLiteDatabase): Promise<SyncSummary> {
  if (inFlight) return inFlight;
  const operation = performSynchronization(db);
  inFlight = operation;
  try {
    return await operation;
  } finally {
    if (inFlight === operation) inFlight = null;
  }
}

async function performSynchronization(db: SQLiteDatabase): Promise<SyncSummary> {
  const pending = await getPendingObservations(db);
  const pushed = pending.length
    ? await pushObservations(
        pending.map((record) => ({
          id: record.id,
          payload: payloadOf(record),
          baseRevision: record.baseRevision,
          createdAt: record.createdAt,
          updatedAt: record.updatedAt,
        })),
      )
    : { accepted: [], conflicts: [] };

  for (const remote of pushed.accepted) {
    const sent = pending.find((record) => record.id === remote.id);
    const latest = await getObservation(db, remote.id);
    if (sent && latest && latest.updatedAt !== sent.updatedAt) {
      await keepEditedObservationPending(db, remote.id, remote.revision);
    } else {
      await applyRemoteObservation(db, remote);
    }
  }
  for (const conflict of pushed.conflicts) {
    const local = await getObservation(db, conflict.id);
    if (local) await markConflict(db, local, conflict.remote);
  }

  const remoteRecords = await pullObservations();
  let pulled = 0;
  for (const remote of remoteRecords) {
    const local = await getObservation(db, remote.id);
    if (!local) {
      await applyRemoteObservation(db, remote);
      pulled += 1;
    } else if (local.syncStatus === "synced" && remote.revision > local.revision) {
      await applyRemoteObservation(db, remote);
      pulled += 1;
    } else if (
      local.syncStatus === "conflict" &&
      local.conflictRemote &&
      remote.revision > local.conflictRemote.revision
    ) {
      await markConflict(db, local, remote);
    } else if (
      local.syncStatus === "pending" &&
      remote.revision > local.baseRevision
    ) {
      await markConflict(db, local, remote);
    }
  }

  const lastSyncedAt = new Date().toISOString();
  await setLastSyncedAt(db, lastSyncedAt);
  publishSyncChange();
  return {
    pushed: pushed.accepted.length,
    pulled,
    conflicts: pushed.conflicts.length,
    lastSyncedAt,
  };
}

export async function resolveConflict(
  db: SQLiteDatabase,
  record: Observation,
  strategy: "local" | "remote",
) {
  if (!record.conflictRemote || record.conflictRevision == null) {
    throw new Error("Cette fiche n’a plus de conflit à résoudre.");
  }
  const payload =
    strategy === "remote"
      ? {
          title: record.conflictRemote.title,
          locality: record.conflictRemote.locality,
          category: record.conflictRemote.category,
          notes: record.conflictRemote.notes,
        }
      : record.conflictLocal ?? payloadOf(record);

  const result = await resolveOnServer(
    record.id,
    strategy,
    payload,
    record.conflictRevision,
  );
  await applyRemoteObservation(db, result.record);
  return result.record;
}

export async function prepareDemoConflict(db: SQLiteDatabase) {
  await synchronize(db);
  const records = await listObservations(db);
  const target = records.find((record) => record.syncStatus === "synced");
  if (!target) {
    throw new Error("Aucune fiche synchronisée à modifier pour la démonstration.");
  }
  const localPayload = {
    ...payloadOf(target),
    notes: target.notes + " Modification locale en attente.",
  };
  const remotePayload = {
    ...payloadOf(target),
    notes: target.notes + " Mise à jour reçue d’une autre équipe.",
  };

  await saveObservation(db, localPayload, target.id);
  await createDemoConflict(target.id, remotePayload);
  return synchronize(db);
}
