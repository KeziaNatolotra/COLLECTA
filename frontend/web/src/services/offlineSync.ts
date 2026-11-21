import api from "./api";

const DATABASE_NAME = "COLLECTA-commune-offline";
const DATABASE_VERSION = 1;
const QUEUE_STORE = "control-operations";
const CACHE_STORE = "reference-cache";

export interface ControlOperation {
  client_operation_id: string;
  qr_code: string;
  statut:
    | "conforme"
    | "paiement_a_effectuer"
    | "retard"
    | "non_identifie"
    | "anomalie"
    | "a_suivre";
  observation?: string;
  latitude?: number;
  longitude?: number;
  effectue_at: string;
}

export interface CachedReferenceData {
  key: string;
  synced_at: string;
  taxpayers: unknown[];
}

export interface SyncResult {
  client_operation_id: string;
  status: "synchronized" | "duplicate" | "conflict";
  message?: string;
}

let databasePromise: Promise<IDBDatabase> | null = null;

function database(): Promise<IDBDatabase> {
  if (databasePromise) return databasePromise;

  databasePromise = new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("Ce navigateur ne prend pas en charge le stockage hors ligne."));
      return;
    }

    const request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(QUEUE_STORE)) {
        db.createObjectStore(QUEUE_STORE, { keyPath: "client_operation_id" });
      }
      if (!db.objectStoreNames.contains(CACHE_STORE)) {
        db.createObjectStore(CACHE_STORE, { keyPath: "key" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Impossible d'ouvrir le stockage hors ligne."));
    request.onblocked = () => reject(new Error("La base hors ligne est bloquée par un autre onglet."));
  });

  return databasePromise;
}

export async function enqueueControl(operation: ControlOperation): Promise<void> {
  const db = await database();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(QUEUE_STORE, "readwrite");
    transaction.objectStore(QUEUE_STORE).put(operation);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Impossible d'enregistrer le contrôle hors ligne."));
    transaction.onabort = () => reject(transaction.error ?? new Error("L'enregistrement hors ligne a été annulé."));
  });
}

export async function readQueue(): Promise<ControlOperation[]> {
  const db = await database();
  return new Promise((resolve, reject) => {
    const request = db.transaction(QUEUE_STORE, "readonly").objectStore(QUEUE_STORE).getAll();
    request.onsuccess = () => resolve((request.result as ControlOperation[]).sort(
      (left, right) => left.effectue_at.localeCompare(right.effectue_at),
    ));
    request.onerror = () => reject(request.error ?? new Error("Impossible de lire la file hors ligne."));
  });
}

export async function removeQueuedControl(id: string): Promise<void> {
  const db = await database();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(QUEUE_STORE, "readwrite");
    transaction.objectStore(QUEUE_STORE).delete(id);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Impossible de supprimer l'opération hors ligne."));
  });
}

export async function saveReferenceCache(cache: CachedReferenceData): Promise<void> {
  const db = await database();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(CACHE_STORE, "readwrite");
    transaction.objectStore(CACHE_STORE).put(cache);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Impossible d'enregistrer le cache hors ligne."));
  });
}

export async function readReferenceCache(): Promise<CachedReferenceData | null> {
  const db = await database();
  return new Promise((resolve, reject) => {
    const request = db.transaction(CACHE_STORE, "readonly").objectStore(CACHE_STORE).get("taxpayers");
    request.onsuccess = () => resolve((request.result as CachedReferenceData | undefined) ?? null);
    request.onerror = () => reject(request.error ?? new Error("Impossible de lire le cache hors ligne."));
  });
}

export async function synchronizeQueue(): Promise<SyncResult[]> {
  const queue = await readQueue();
  const results: SyncResult[] = [];

  for (let offset = 0; offset < queue.length; offset += 100) {
    const operations = queue.slice(offset, offset + 100);
    const { data } = await api.post("/api/sync", { operations });
    const batchResults = data.results as Array<SyncResult>;
    for (const result of batchResults) {
      if (result.status === "synchronized" || result.status === "duplicate") {
        await removeQueuedControl(result.client_operation_id);
      }
      results.push(result);
    }
  }

  return results;
}
