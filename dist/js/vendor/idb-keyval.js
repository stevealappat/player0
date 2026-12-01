// Minimal IndexedDB key-value store (compatible with idb-keyval get/set/del API)
const DB_NAME = 'player0-keyval';
const STORE_NAME = 'keyval';

function openStore(mode) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE_NAME)) {
        req.result.createObjectStore(STORE_NAME);
      }
    };
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction(STORE_NAME, mode);
      tx.oncomplete = () => db.close();
      tx.onabort = () => db.close();
      resolve(tx.objectStore(STORE_NAME));
    };
  });
}

function promisifyRequest(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function get(key) {
  const store = await openStore('readonly');
  return promisifyRequest(store.get(key));
}

export async function set(key, value) {
  const store = await openStore('readwrite');
  return promisifyRequest(store.put(value, key));
}

export async function del(key) {
  const store = await openStore('readwrite');
  return promisifyRequest(store.delete(key));
}
