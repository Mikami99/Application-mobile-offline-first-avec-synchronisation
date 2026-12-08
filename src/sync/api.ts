import type {
  ObservationPayload,
  RemoteObservation,
  SyncResponse,
} from "@/domain/observation";

const API_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "") ?? "http://localhost:4000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(API_URL + path, {
      ...init,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...init?.headers,
      },
    });
    const body = (await response.json().catch(() => ({}))) as {
      message?: string;
    };
    if (!response.ok) {
      throw new Error(body.message ?? "Le serveur n’a pas accepté la demande.");
    }
    return body as T;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(
        "Le serveur ne répond pas. Les fiches restent enregistrées sur l’appareil.",
      );
    }
    if (error instanceof TypeError) {
      throw new Error(
        "Serveur inaccessible. Vérifie la connexion et l’adresse de l’API.",
      );
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function pushObservations(
  records: Array<{
    id: string;
    payload: ObservationPayload;
    baseRevision: number;
    createdAt: string;
    updatedAt: string;
  }>,
) {
  return request<SyncResponse>("/api/sync/push", {
    method: "POST",
    body: JSON.stringify({ records }),
  });
}

export async function pullObservations() {
  const result = await request<{ records: RemoteObservation[] }>("/api/records");
  return result.records;
}

export async function resolveOnServer(
  id: string,
  strategy: "local" | "remote",
  payload: ObservationPayload,
  expectedRevision: number,
) {
  return request<{ record: RemoteObservation }>(
    "/api/records/" + encodeURIComponent(id) + "/resolve",
    {
      method: "POST",
      body: JSON.stringify({ strategy, payload, expectedRevision }),
    },
  );
}

export async function createDemoConflict(
  id: string,
  payload: ObservationPayload,
) {
  return request<{ record: RemoteObservation }>("/api/demo/conflict", {
    method: "POST",
    body: JSON.stringify({ id, payload }),
  });
}

export async function checkServer() {
  return request<{ ok: boolean; serverTime: string }>("/api/health");
}
