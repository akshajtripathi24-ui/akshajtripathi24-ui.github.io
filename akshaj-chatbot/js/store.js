// Everything the chatbot remembers is saved here, in this browser only (IndexedDB). Each account sees only its own things.
const STORES = ["chats", "projects", "memory", "facts", "plans", "skills"];
let opening = null;
function open() {
  return opening ??= new Promise((ok, fail) => {
    const r = indexedDB.open("akshaj-chatbot", 4);
    r.onupgradeneeded = () => STORES.filter((s) => !r.result.objectStoreNames.contains(s)).forEach((s) => r.result.createObjectStore(s, { keyPath: "id" }).createIndex("account", "account"));
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); opening = null; }; ok(r.result); };   // another tab with a newer version may go first
    r.onerror = () => { opening = null; fail(r.error); };
  });
}
async function run(store, mode, work) {
  const db = await open();
  return new Promise((ok, fail) => {
    const t = db.transaction(store, mode), req = work(t.objectStore(store));
    t.oncomplete = () => ok(req?.result);
    t.onerror = t.onabort = () => fail(t.error);
  });
}
export const newId = () => crypto.randomUUID();
export const put = (store, item) => run(store, "readwrite", (s) => s.put(item));
export const remove = (store, id) => run(store, "readwrite", (s) => s.delete(id));
export const all = (store, account) => run(store, "readonly", (s) => s.index("account").getAll(account));
// Changes one saved thing in a single step, so two open tabs can't both do it. fn gets the saved copy and answers the new one, or null for "leave it".
export async function change(store, id, fn) {
  const db = await open(); let out = null;
  return new Promise((ok, fail) => {
    const t = db.transaction(store, "readwrite"), s = t.objectStore(store), g = s.get(id);
    g.onsuccess = () => { out = g.result ? fn(g.result) : null; if (out) s.put(out); };
    t.oncomplete = () => ok(out); t.onerror = t.onabort = () => fail(t.error);
  });
}
export async function removeAll(account) {
  for (const store of STORES) for (const item of await all(store, account)) await remove(store, item.id);
}
export async function moveAll(from, to) {
  for (const store of STORES) for (const item of await all(store, from)) await put(store, { ...item, account: to });
}
export async function exportAll(account) {
  const out = { app: "akshaj-chatbot", version: 1, exported: new Date().toISOString() };
  for (const store of STORES) out[store] = await all(store, account);
  return out;
}
export async function importAll(account, data) {
  if (data?.app !== "akshaj-chatbot") throw new Error("That isn't an Akshaj Chatbot backup.");
  let n = 0;
  const ids = new Map();   // new ids, so importing twice or into another account never overwrites anything
  for (const store of ["projects", "chats", "memory", "facts", "plans", "skills"]) for (const item of data[store] || []) {
    const id = newId(); ids.set(item.id, id);
    await put(store, { ...item, id, account, ...(item.project ? { project: ids.get(item.project) || null } : {}) }); n++;
  }
  return n;
}
export const local = {
  get(k, fallback = null) { try { return JSON.parse(localStorage.getItem("akshaj-chatbot:" + k)) ?? fallback; } catch { return fallback; } },
  set(k, v) { try { localStorage.setItem("akshaj-chatbot:" + k, JSON.stringify(v)); } catch { /* storage is off */ } },
  remove(k) { try { localStorage.removeItem("akshaj-chatbot:" + k); } catch { /* storage is off */ } },
};
