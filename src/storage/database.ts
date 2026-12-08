import type { SQLiteDatabase } from "expo-sqlite";

import {
  type Category,
  type Observation,
  type ObservationPayload,
  type RemoteObservation,
  type SyncStatus,
  createId,
} from "@/domain/observation";

type ObservationRow = {
  id: string;
  title: string;
  locality: string;
  category: Category;
  notes: string;
  created_at: string;
  updated_at: string;
  sync_status: SyncStatus;
  revision: number;
  base_revision: number;
  conflict_local: string | null;
  conflict_remote: string | null;
  conflict_revision: number | null;
};

const DEMO_RECORDS: ObservationPayload[] = [
  {
    title: "Disponibilité des soins",
    locality: "Ambohimanarina",
    category: "Santé",
    notes: "Le centre ouvre à 8 h. La permanence du mercredi reste à confirmer.",
  },
  {
    title: "Point d’eau communautaire",
    locality: "Ankadifotsy",
    category: "Eau",
    notes: "Robinet fonctionnel lors du passage. Débit réduit en fin de journée.",
  },
  {
    title: "Visite de l’école primaire",
    locality: "Ambohipo",
    category: "Éducation",
    notes: "Deux salles nécessitent une réparation avant la prochaine saison des pluies.",
  },
];

export async function migrateDatabase(db: SQLiteDatabase) {
  await db.execAsync(
    [
      "PRAGMA journal_mode = WAL;",
      "CREATE TABLE IF NOT EXISTS observations (",
      "id TEXT PRIMARY KEY NOT NULL,",
      "title TEXT NOT NULL,",
      "locality TEXT NOT NULL,",
      "category TEXT NOT NULL,",
      "notes TEXT NOT NULL,",
      "created_at TEXT NOT NULL,",
      "updated_at TEXT NOT NULL,",
      "sync_status TEXT NOT NULL DEFAULT 'pending',",
      "revision INTEGER NOT NULL DEFAULT 0,",
      "base_revision INTEGER NOT NULL DEFAULT 0,",
      "conflict_local TEXT,",
      "conflict_remote TEXT,",
      "conflict_revision INTEGER",
      ");",
      "CREATE INDEX IF NOT EXISTS observations_status_idx ON observations(sync_status, updated_at);",
      "CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);",
    ].join("\n"),
  );

  const seeded = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM app_meta WHERE key = ?",
    "demo_seeded",
  );
  if (!seeded) {
    const now = Date.now();
    for (let index = 0; index < DEMO_RECORDS.length; index += 1) {
      const item = DEMO_RECORDS[index];
      const createdAt = new Date(now - (index + 1) * 60 * 60 * 1000).toISOString();
      await db.runAsync(
        "INSERT OR IGNORE INTO observations " +
          "(id, title, locality, category, notes, created_at, updated_at, sync_status, revision, base_revision) " +
          "VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', 0, 0)",
        createId(),
        item.title,
        item.locality,
        item.category,
        item.notes,
        createdAt,
        createdAt,
      );
    }
    await db.runAsync(
      "INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)",
      "demo_seeded",
      "true",
    );
  }
}

function mapRow(row: ObservationRow): Observation {
  return {
    id: row.id,
    title: row.title,
    locality: row.locality,
    category: row.category,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    syncStatus: row.sync_status,
    revision: row.revision,
    baseRevision: row.base_revision,
    conflictLocal: row.conflict_local
      ? (JSON.parse(row.conflict_local) as ObservationPayload)
      : null,
    conflictRemote: row.conflict_remote
      ? (JSON.parse(row.conflict_remote) as RemoteObservation)
      : null,
    conflictRevision: row.conflict_revision,
  };
}

export async function listObservations(db: SQLiteDatabase) {
  const rows = await db.getAllAsync<ObservationRow>(
    "SELECT * FROM observations ORDER BY updated_at DESC",
  );
  return rows.map(mapRow);
}

export async function getObservation(db: SQLiteDatabase, id: string) {
  const row = await db.getFirstAsync<ObservationRow>(
    "SELECT * FROM observations WHERE id = ?",
    id,
  );
  return row ? mapRow(row) : null;
}

export async function getPendingObservations(db: SQLiteDatabase) {
  const rows = await db.getAllAsync<ObservationRow>(
    "SELECT * FROM observations WHERE sync_status = 'pending' ORDER BY updated_at ASC",
  );
  return rows.map(mapRow);
}

export async function saveObservation(
  db: SQLiteDatabase,
  payload: ObservationPayload,
  id?: string,
) {
  const current = id ? await getObservation(db, id) : null;
  if (current?.syncStatus === "conflict") {
    throw new Error("Résous le conflit avant de modifier cette fiche.");
  }

  const now = new Date().toISOString();
  const record: Observation = {
    id: current?.id ?? createId(),
    ...payload,
    createdAt: current?.createdAt ?? now,
    updatedAt: now,
    syncStatus: "pending",
    revision: current?.revision ?? 0,
    baseRevision: current?.baseRevision ?? current?.revision ?? 0,
    conflictLocal: null,
    conflictRemote: null,
    conflictRevision: null,
  };
  await db.runAsync(
    "INSERT INTO observations " +
      "(id, title, locality, category, notes, created_at, updated_at, sync_status, revision, base_revision, conflict_local, conflict_remote, conflict_revision) " +
      "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, NULL) " +
      "ON CONFLICT(id) DO UPDATE SET title = excluded.title, locality = excluded.locality, " +
      "category = excluded.category, notes = excluded.notes, updated_at = excluded.updated_at, " +
      "sync_status = excluded.sync_status, conflict_local = NULL, conflict_remote = NULL, conflict_revision = NULL",
    record.id,
    record.title,
    record.locality,
    record.category,
    record.notes,
    record.createdAt,
    record.updatedAt,
    record.syncStatus,
    record.revision,
    record.baseRevision,
  );
  return record;
}

export async function applyRemoteObservation(
  db: SQLiteDatabase,
  remote: RemoteObservation,
) {
  await db.runAsync(
    "INSERT INTO observations " +
      "(id, title, locality, category, notes, created_at, updated_at, sync_status, revision, base_revision, conflict_local, conflict_remote, conflict_revision) " +
      "VALUES (?, ?, ?, ?, ?, ?, ?, 'synced', ?, ?, NULL, NULL, NULL) " +
      "ON CONFLICT(id) DO UPDATE SET title = excluded.title, locality = excluded.locality, " +
      "category = excluded.category, notes = excluded.notes, updated_at = excluded.updated_at, " +
      "sync_status = 'synced', revision = excluded.revision, base_revision = excluded.base_revision, " +
      "conflict_local = NULL, conflict_remote = NULL, conflict_revision = NULL",
    remote.id,
    remote.title,
    remote.locality,
    remote.category,
    remote.notes,
    remote.createdAt,
    remote.updatedAt,
    remote.revision,
    remote.revision,
  );
}

export async function keepEditedObservationPending(
  db: SQLiteDatabase,
  id: string,
  revision: number,
) {
  await db.runAsync(
    "UPDATE observations SET revision = ?, base_revision = ?, sync_status = 'pending' " +
      "WHERE id = ?",
    revision,
    revision,
    id,
  );
}

export async function markConflict(
  db: SQLiteDatabase,
  local: Observation,
  remote: RemoteObservation,
) {
  await db.runAsync(
    "UPDATE observations SET sync_status = 'conflict', conflict_local = ?, conflict_remote = ?, " +
      "conflict_revision = ? WHERE id = ?",
    JSON.stringify({
      title: local.title,
      locality: local.locality,
      category: local.category,
      notes: local.notes,
    }),
    JSON.stringify(remote),
    remote.revision,
    local.id,
  );
}

export async function getLastSyncedAt(db: SQLiteDatabase) {
  const row = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM app_meta WHERE key = ?",
    "last_synced_at",
  );
  return row?.value ?? null;
}

export async function setLastSyncedAt(db: SQLiteDatabase, value: string) {
  await db.runAsync(
    "INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)",
    "last_synced_at",
    value,
  );
}

export async function countObservations(db: SQLiteDatabase) {
  const row = await db.getFirstAsync<{
    total: number;
    synced: number;
    pending: number;
    conflicts: number;
  }>(
    "SELECT COUNT(*) AS total, " +
      "SUM(CASE WHEN sync_status = 'synced' THEN 1 ELSE 0 END) AS synced, " +
      "SUM(CASE WHEN sync_status = 'pending' THEN 1 ELSE 0 END) AS pending, " +
      "SUM(CASE WHEN sync_status = 'conflict' THEN 1 ELSE 0 END) AS conflicts " +
      "FROM observations",
  );
  return {
    total: row?.total ?? 0,
    synced: row?.synced ?? 0,
    pending: row?.pending ?? 0,
    conflicts: row?.conflicts ?? 0,
  };
}
