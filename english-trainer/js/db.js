// Мінімальна обгортка над IndexedDB. Усі дані живуть тільки на цьому пристрої.
const DB_NAME = 'english-trainer';
const DB_VER = 1;
const STORES = {
  books: { keyPath: 'id' },
  units: { keyPath: 'id' },
  cards: { keyPath: 'id' },
  log: { keyPath: 'id', autoIncrement: true },
  listening: { keyPath: 'id' },
  time: { keyPath: 'id' },
  meta: { keyPath: 'key' },
};

let dbPromise = null;

function open() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VER);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const [name, opts] of Object.entries(STORES)) {
        if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, opts);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function tx(store, mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    let result;
    t.oncomplete = () => resolve(result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
    result = fn(t.objectStore(store));
  }).then(async (r) => {
    // IDBRequest результати доступні лише після завершення
    return r && typeof r === 'object' && 'result' in r && 'readyState' in r ? r.result : r;
  });
}

export const db = {
  get: (store, key) => tx(store, 'readonly', (s) => s.get(key)),
  all: (store) => tx(store, 'readonly', (s) => s.getAll()),
  put: (store, val) => tx(store, 'readwrite', (s) => s.put(val)),
  del: (store, key) => tx(store, 'readwrite', (s) => s.delete(key)),
  clear: (store) => tx(store, 'readwrite', (s) => s.clear()),
  async bulkPut(store, vals) {
    if (!vals.length) return;
    const d = await open();
    return new Promise((resolve, reject) => {
      const t = d.transaction(store, 'readwrite');
      const s = t.objectStore(store);
      vals.forEach((v) => s.put(v));
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
    });
  },
};

export async function getMeta(key, fallback) {
  const row = await db.get('meta', key);
  return row ? row.value : fallback;
}
export const setMeta = (key, value) => db.put('meta', { key, value });

export async function exportAll() {
  const out = { app: 'english-trainer', version: 1, exportedAt: new Date().toISOString(), stores: {} };
  for (const name of Object.keys(STORES)) out.stores[name] = await db.all(name);
  out.stores.meta = out.stores.meta.map((r) => (r.key === 'settings' ? { ...r, value: { ...r.value, aiKey: '' } } : r));
  return out;
}

export async function importAll(data) {
  if (!data || data.app !== 'english-trainer' || !data.stores) throw new Error('Це не файл резервної копії цього застосунку.');
  for (const name of Object.keys(STORES)) {
    await db.clear(name);
    await db.bulkPut(name, data.stores[name] || []);
  }
}

export async function wipeAll() {
  for (const name of Object.keys(STORES)) await db.clear(name);
}

export async function persistStorage() {
  try {
    if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist();
  } catch (e) { /* не критично */ }
  return false;
}
