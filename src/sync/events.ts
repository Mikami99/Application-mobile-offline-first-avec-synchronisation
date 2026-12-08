type SyncListener = () => void;

const listeners = new Set<SyncListener>();

export function subscribeToSyncChanges(listener: SyncListener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function publishSyncChange() {
  for (const listener of listeners) listener();
}
