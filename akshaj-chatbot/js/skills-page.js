// The Skills page: see every skill, switch it on or off, use one in a chat, and make your own.
import * as store from "./store.js";
import * as K from "./skills.js";
import { esc } from "./markdown.js";
import { icon } from "./icons.js";
const $ = (id) => document.getElementById(id);
let me, tools, own = [];
const offKey = () => "skills-off:" + me.id, off = () => store.local.get(offKey(), []);
export const list = () => K.all(own, off());
export const get = (id) => list().find((s) => s.id === id);
export async function reload() { own = (await store.all("skills", me.id)).sort((a, b) => a.name.localeCompare(b.name)); draw(); }
export async function add(s) {   // the same name again replaces the old one, so there are never two
  const old = own.find((x) => x.name.toLowerCase() === s.name.toLowerCase()), it = { ...old, ...s, id: old?.id || store.newId(), account: me.id, on: true };
  await store.put("skills", it); await reload(); return { skill: it, replaced: Boolean(old) };
}
export function draw() {
  if ($("skills").hidden) return;
  const q = $("skill-find").value.trim().toLowerCase(), some = list().filter((s) => !q || (s.name + " " + s.when + " " + s.how).toLowerCase().includes(q)), open = new Set([...document.querySelectorAll("#skill-list details[open]")].map((d) => d.dataset.id));
  $("skill-list").innerHTML = ["Yours", ...K.GROUPS].map((g) => {
    const in_ = some.filter((s) => s.group === g); if (!in_.length && (g !== "Yours" || q)) return "";
    return `<h2>${g}</h2><ul class="plainlist skills">${in_.map((s) => `<li class="${s.on ? "" : "off"}"><details data-id="${s.id}" ${open.has(s.id) ? "open" : ""}><summary><b>${esc(s.name)}</b><small>${s.on ? "For: " + esc(s.when.split(", ").slice(0, 3).join(", ")) : "Off"}</small></summary><p>${esc(s.how)}</p><p class="dim">Switches on when you write: ${esc(s.when)}</p>${s.builtIn ? "" : `<div class="row"><button class="btn quiet" type="button" data-do="edit" data-id="${s.id}">Change</button><button class="btn quiet" type="button" data-do="delete" data-id="${s.id}">Delete</button></div>`}</details><button class="btn quiet" type="button" data-do="use" data-id="${s.id}" aria-label="Use ${esc(s.name)}">Use</button><label class="switch" title="On or off"><input type="checkbox" role="switch" data-do="on" data-id="${s.id}" aria-label="${esc(s.name)}" ${s.on ? "checked" : ""}><i></i></label></li>`).join("") || `<li class="dim">None yet. Press "New skill", or say "make a skill called Haiku: always answer with a haiku" in a chat.</li>`}</ul>`;
  }).join("") || `<p class="dim">No skills match.</p>`;
}
export function edit(s) {
  const box = tools.dialog(`<form><h2>${s ? "Change skill" : "New skill"}</h2><label>Name<input name="name" maxlength="40" required value="${esc(s?.name || "")}" placeholder="Example: Lab report"></label><label>What should it do?<small>Say what a good answer looks like.</small><textarea name="how" rows="6" maxlength="1500" required>${esc(s?.how || "")}</textarea></label><label>Words that switch it on<small>Put commas between them. Leave it empty to use the name.</small><input name="when" maxlength="200" value="${esc(s?.when || "")}" placeholder="lab report, experiment write-up"></label><p class="problem" role="alert" hidden></p><div class="row"><button class="btn primary">Save</button><button class="btn" type="button" data-close>Cancel</button></div></form>`, async (f) => {
    try {
      const made = K.make(Object.fromEntries(f)); if (own.some((x) => x.id !== s?.id && x.name.toLowerCase() === made.name.toLowerCase())) throw new Error("You already have a skill with that name.");
      if (s) { await store.put("skills", { ...own.find((x) => x.id === s.id), ...made }); await reload(); } else await add(made); tools.toast("Saved");
    } catch (e) { const p = box.querySelector(".problem"); p.textContent = e.message; p.hidden = false; return false; }
  });
}
export async function init(account, how) {
  me = account; tools = how; $("skill-find").oninput = draw; $("skill-new").onclick = () => edit();
  $("skill-list").addEventListener("click", (e) => {
    const b = e.target.closest("[data-do]"); if (!b) return; const s = get(b.dataset.id), what = b.dataset.do; if (!s) return;
    if (what === "use") tools.use(s); if (what === "edit") edit(s);
    if (what === "delete") tools.askSure("Delete this skill?", `"${s.name}" will be gone for good.`, "Delete", async () => { await store.remove("skills", s.id); await reload(); });
    if (what === "on") { if (s.builtIn) { store.local.set(offKey(), b.checked ? off().filter((x) => x !== s.id) : [...off(), s.id]); draw(); } else store.put("skills", { ...own.find((x) => x.id === s.id), on: b.checked }).then(reload); }
  });
  await reload();
}
