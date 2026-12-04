import { recordSchema, type SourceRecord } from "./model";
function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Browser storage is unavailable. Enable IndexedDB to use the registry."));
      return;
    }
    const request = indexedDB.open("lexforge-legal-registry", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("sources", { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error("Could not open local registry storage."));
    request.onblocked = () => reject(new Error("Close other LexForge tabs and try again."));
  });
}
export async function listSources(): Promise<SourceRecord[]> {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const req = db.transaction("sources", "readonly").objectStore("sources").getAll();
      req.onsuccess = () => {
        try {
          resolve(
            recordSchema
              .array()
              .parse(req.result)
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
          );
        } catch {
          reject(
            new Error("Stored registry data could not be validated. No records were overwritten."),
          );
        }
      };
      req.onerror = () => reject(new Error("Could not read saved sources."));
    });
  } finally {
    db.close();
  }
}
export async function saveSource(value: SourceRecord, newRecord = false): Promise<void> {
  const source = recordSchema.parse(value);
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("sources", "readwrite");
      const store = tx.objectStore("sources");
      if (newRecord) store.add(source);
      else {
        const req = store.get(source.id);
        req.onsuccess = () => {
          const old = recordSchema.safeParse(req.result);
          if (!old.success) {
            tx.abort();
            return;
          }
          // Status updates only: original text and provenance cannot be overwritten.
          store.put(
            recordSchema.parse({
              ...old.data,
              status: source.status,
              officialSourceConfirmed: source.officialSourceConfirmed,
              verifiedAt: source.verifiedAt,
            }),
          );
        };
      }
      tx.oncomplete = () => resolve();
      tx.onerror = tx.onabort = () =>
        reject(
          new Error(
            "Could not save the source. Storage may be full or unavailable; your draft has been retained.",
          ),
        );
    });
  } finally {
    db.close();
  }
}
