import type { AiBodyReport, BodyPhotoSession } from "@/types/fitness";

const DB_NAME = "myownfitness_body_intelligence";
const DB_VERSION = 1;
const STORE_SESSIONS = "photo_sessions";
const STORE_BLOBS = "photo_blobs";
const STORE_REPORTS = "ai_body_reports";

interface StoredBlobRecord {
  blobId: string;
  blob: Blob;
}

function isIndexedDbAvailable(): boolean {
  return typeof window !== "undefined" && typeof window.indexedDB !== "undefined";
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbAvailable()) {
      reject(new Error("IndexedDB is not available in this environment."));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_SESSIONS)) {
        db.createObjectStore(STORE_SESSIONS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS, { keyPath: "blobId" });
      }
      if (!db.objectStoreNames.contains(STORE_REPORTS)) {
        db.createObjectStore(STORE_REPORTS, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Failed to open IndexedDB."));
  });
}

function runTransaction<T>(
  db: IDBDatabase,
  storeNames: string[],
  mode: IDBTransactionMode,
  executor: (tx: IDBTransaction) => Promise<T> | T
): Promise<T> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeNames, mode);
    let resultValue: T;

    Promise.resolve(executor(tx))
      .then((val) => {
        resultValue = val;
      })
      .catch((err) => {
        tx.abort();
        reject(err);
      });

    tx.oncomplete = () => resolve(resultValue);
    tx.onerror = () =>
      reject(tx.error ?? new Error("IndexedDB transaction failed."));
    tx.onabort = () =>
      reject(tx.error ?? new Error("IndexedDB transaction aborted."));
  });
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("IndexedDB request failed."));
  });
}

/**
 * Private local binary-storage repository powered by IndexedDB.
 * Keeps compressed photographs and AI reports cleanly out of localStorage,
 * while remaining swappable for Supabase Storage + Postgres later.
 */
export const photoStorageRepository = {
  async listSessions(): Promise<BodyPhotoSession[]> {
    if (!isIndexedDbAvailable()) return [];
    const db = await openDatabase();
    try {
      const tx = db.transaction([STORE_SESSIONS], "readonly");
      const store = tx.objectStore(STORE_SESSIONS);
      const all = (await requestToPromise(store.getAll())) as BodyPhotoSession[];
      return all.sort((a, b) => {
        const byDate = b.date.localeCompare(a.date);
        if (byDate !== 0) return byDate;
        return b.createdAt.localeCompare(a.createdAt);
      });
    } finally {
      db.close();
    }
  },

  async saveSession(
    session: BodyPhotoSession,
    blobsById: Record<string, Blob>
  ): Promise<void> {
    const db = await openDatabase();
    try {
      await runTransaction(
        db,
        [STORE_SESSIONS, STORE_BLOBS],
        "readwrite",
        async (tx) => {
          const blobStore = tx.objectStore(STORE_BLOBS);
          for (const [blobId, blob] of Object.entries(blobsById)) {
            const record: StoredBlobRecord = { blobId, blob };
            blobStore.put(record);
          }
          const sessionStore = tx.objectStore(STORE_SESSIONS);
          sessionStore.put(session);
        }
      );
    } finally {
      db.close();
    }
  },

  async deleteSession(session: BodyPhotoSession): Promise<void> {
    const db = await openDatabase();
    try {
      const blobIds = Object.values(session.photos)
        .filter((meta): meta is NonNullable<typeof meta> => Boolean(meta))
        .map((meta) => meta.blobId);

      await runTransaction(
        db,
        [STORE_SESSIONS, STORE_BLOBS],
        "readwrite",
        async (tx) => {
          const blobStore = tx.objectStore(STORE_BLOBS);
          for (const id of blobIds) {
            blobStore.delete(id);
          }
          tx.objectStore(STORE_SESSIONS).delete(session.id);
        }
      );
    } finally {
      db.close();
    }
  },

  async getBlob(blobId: string): Promise<Blob | null> {
    if (!isIndexedDbAvailable()) return null;
    const db = await openDatabase();
    try {
      const tx = db.transaction([STORE_BLOBS], "readonly");
      const record = (await requestToPromise(
        tx.objectStore(STORE_BLOBS).get(blobId)
      )) as StoredBlobRecord | undefined;
      return record ? record.blob : null;
    } finally {
      db.close();
    }
  },

  async listReports(): Promise<AiBodyReport[]> {
    if (!isIndexedDbAvailable()) return [];
    const db = await openDatabase();
    try {
      const tx = db.transaction([STORE_REPORTS], "readonly");
      const all = (await requestToPromise(
        tx.objectStore(STORE_REPORTS).getAll()
      )) as AiBodyReport[];
      return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } finally {
      db.close();
    }
  },

  async saveReport(report: AiBodyReport): Promise<void> {
    const db = await openDatabase();
    try {
      await runTransaction(db, [STORE_REPORTS], "readwrite", (tx) => {
        tx.objectStore(STORE_REPORTS).put(report);
      });
    } finally {
      db.close();
    }
  },

  async deleteReport(id: string): Promise<void> {
    const db = await openDatabase();
    try {
      await runTransaction(db, [STORE_REPORTS], "readwrite", (tx) => {
        tx.objectStore(STORE_REPORTS).delete(id);
      });
    } finally {
      db.close();
    }
  },

  async clearAll(): Promise<void> {
    if (!isIndexedDbAvailable()) return;
    const db = await openDatabase();
    try {
      await runTransaction(
        db,
        [STORE_SESSIONS, STORE_BLOBS, STORE_REPORTS],
        "readwrite",
        (tx) => {
          tx.objectStore(STORE_SESSIONS).clear();
          tx.objectStore(STORE_BLOBS).clear();
          tx.objectStore(STORE_REPORTS).clear();
        }
      );
    } finally {
      db.close();
    }
  },
};
