import { useCallback, useEffect, useRef } from "react";
import { AppState } from "react-native";
import { useNetworkState } from "expo-network";
import { useSQLiteContext } from "expo-sqlite";

import { synchronize } from "@/sync/synchronize";

export function AutoSync() {
  const db = useSQLiteContext();
  const network = useNetworkState();
  const lastAttempt = useRef(0);

  const trySync = useCallback(() => {
    if (network.isConnected === false || network.isInternetReachable === false) return;
    if (Date.now() - lastAttempt.current < 5000) return;
    lastAttempt.current = Date.now();
    void synchronize(db).catch(() => {
      // Le tableau de bord reste local ; l’onglet Sync affichera l’état du serveur.
    });
  }, [db, network.isConnected, network.isInternetReachable]);

  useEffect(() => {
    trySync();
  }, [trySync]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") trySync();
    });
    return () => subscription.remove();
  }, [trySync]);

  return null;
}
