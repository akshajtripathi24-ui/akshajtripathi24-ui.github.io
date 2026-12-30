// Accounts. Chats always stay on this device. With an email sign-in, only the account's name, picture and settings are saved online.
import { local, newId } from "./store.js";
export const GUEST = { id: "guest", name: "", emoji: "🙂" };
export const EMOJI = ["🙂", "😎", "🤖", "🚀", "🦊", "🐼", "🐸", "🦉", "🌟", "⚡", "🎮", "🎨", "📚", "🏀", "🎵", "🌈"];
export const DEFAULTS = { theme: "dark", size: "normal", enter: "send", style: "normal", customStyle: "", about: "", search: "auto", speed: true, instant: true, memory: true };
export const list = () => local.get("accounts", []);
export const current = () => list().find((a) => a.id === local.get("current")) || GUEST;
export const use = (id) => local.set("current", id);
export const settings = (id = current().id) => ({ ...DEFAULTS, ...local.get("settings:" + id, {}) });
export function save(account) {
  const all = list(), i = all.findIndex((a) => a.id === account.id);
  if (i < 0) all.push(account); else all[i] = account;
  local.set("accounts", all);
}
export function create(name, emoji, uid = null) {
  const a = { id: newId(), name: name.trim().slice(0, 40), emoji, uid };
  if (!a.name) throw new Error("Type a name first.");
  save(a); return a;
}
export function forget(id) {
  local.set("accounts", list().filter((a) => a.id !== id)); local.remove("settings:" + id);
  if (local.get("current") === id) local.remove("current");
}
export async function saveSettings(s) {
  const a = current(); local.set("settings:" + a.id, s);
  if (!a.uid) return;
  try { await (await import("./cloud.js")).saveAccount(a, s); } catch (e) { console.warn("The settings are saved here, but not online:", e); }
}
