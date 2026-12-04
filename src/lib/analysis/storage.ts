import { analysisSchema, type Analysis } from "./model";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Browser storage is unavailable. Enable IndexedDB and retry."));
      return;
    }
    const req = indexedDB.open("lexforge-analysis-history", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("analyses", { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(new Error("Could not open saved analysis history."));
    req.onblocked = () => reject(new Error("Close other LexForge tabs and retry."));
  });
}
export async function saveAnalysis(value: Analysis) {
  const data = analysisSchema.parse(value);
  const db = await open();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("analyses", "readwrite");
      tx.objectStore("analyses").add(data);
      tx.oncomplete = () => resolve();
      tx.onerror = tx.onabort = () =>
        reject(
          new Error(
            "Analysis could not be saved. Storage may be full; your form has been retained. Retry after freeing browser storage.",
          ),
        );
    });
  } finally {
    db.close();
  }
}
export async function listAnalyses(): Promise<Analysis[]> {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const req = db.transaction("analyses", "readonly").objectStore("analyses").getAll();
      req.onsuccess = () => {
        const parsed = analysisSchema.array().safeParse(req.result);
        if (!parsed.success) {
          reject(new Error("Saved analyses failed validation. No history was changed."));
          return;
        }
        resolve(parsed.data.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      };
      req.onerror = () => reject(new Error("Could not read saved analysis history."));
    });
  } finally {
    db.close();
  }
}
