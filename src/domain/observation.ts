export const CATEGORIES = ["Santé", "Eau", "Éducation", "Autre"] as const;

export type Category = (typeof CATEGORIES)[number];
export type SyncStatus = "pending" | "synced" | "conflict";

export type ObservationPayload = {
  title: string;
  locality: string;
  category: Category;
  notes: string;
};

export type Observation = ObservationPayload & {
  id: string;
  createdAt: string;
  updatedAt: string;
  syncStatus: SyncStatus;
  revision: number;
  baseRevision: number;
  conflictLocal: ObservationPayload | null;
  conflictRemote: RemoteObservation | null;
  conflictRevision: number | null;
};

export type RemoteObservation = ObservationPayload & {
  id: string;
  createdAt: string;
  updatedAt: string;
  revision: number;
};

export type SyncResponse = {
  accepted: RemoteObservation[];
  conflicts: Array<{
    id: string;
    local: ObservationPayload;
    remote: RemoteObservation;
  }>;
};

export function createId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}
