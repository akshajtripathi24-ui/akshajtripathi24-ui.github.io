// The accounts page. It's separate from the chat because Google's sign-in window can't work on the chat page's security settings.
import * as acc from "./accounts.js";
import * as cloud from "./cloud.js";
import { esc } from "./markdown.js";
import { moveAll, removeAll, all } from "./store.js";
const $ = (id) => document.getElementById(id), view = $("view");
const problem = (t = "") => { $("problem").textContent = t; $("problem").hidden = !t; };
const go = (id) => { acc.use(id); location.href = "chat.html"; };
let user = null;
async function attempt(button, work) {
  problem(); if (button) button.disabled = true;
  try { await work(); } catch (e) { console.warn(e); problem(cloud.explain(e)); } finally { if (button) button.disabled = false; }
}
const row = (a) => `<li><button class="pick" data-pick="${esc(a.id)}"><span class="face">${esc(a.emoji)}</span><span><b>${esc(a.name || "Guest")}</b><small>${a.id === "guest" ? "No account. Saved only on this device." : a.uid ? "On your email" : "Only on this device"}</small></span></button>${a.id === "guest" ? "" : `<button class="btn quiet" data-drop="${esc(a.id)}" aria-label="Delete ${esc(a.name)}">Delete</button>`}</li>`;

async function show() {
  problem();
  if (cloud.ready) { try { user = await cloud.user(); } catch (e) { problem("The sign-in service couldn't be reached. You can still use accounts on this device."); } }
  if (user && !user.emailVerified) return verify();
  if (user) for (const a of await cloud.accounts()) {   // accounts made on another device
    acc.save({ id: a.id, name: a.name, emoji: a.emoji, uid: user.uid }); localStorage.setItem("akshaj-chatbot:settings:" + a.id, JSON.stringify(a.settings || {}));
  }
  const mine = acc.list().filter((a) => !a.uid || a.uid === user?.uid);
  view.innerHTML = `<h2>Who's chatting?</h2><ul class="people">${row(acc.GUEST)}${mine.map(row).join("")}</ul>
    <form id="make"><h3>Add an account</h3><label>Name<input id="newname" maxlength="40" required autocomplete="off"></label>
    <fieldset class="faces"><legend>Picture</legend>${acc.EMOJI.map((e, i) => `<label><input type="radio" name="face" value="${e}" ${i ? "" : "checked"}><span>${e}</span></label>`).join("")}</fieldset>
    <label class="check"><input type="checkbox" id="bring"> Move my guest chats into it</label><button class="btn primary">Add account</button></form>
    ${user ? `<section><h3>Your email</h3><p>Signed in as <b>${esc(user.email)}</b>. Every account you add here goes on this email. Your names and settings are saved online. Your chats stay on this device.</p><div class="row"><button class="btn" id="out">Sign out</button><button class="btn quiet" id="gone">Delete my login</button></div></section>`
    : cloud.ready ? `<section><h3>Put accounts on your email</h3><p>Use the same accounts and settings on every device. Your chats stay on this device.</p><button class="btn wide" id="google">Continue with Google</button><p class="or">or</p>
      <form id="login"><label>Email<input id="email" type="email" required autocomplete="email"></label><label>Password<input id="password" type="password" minlength="8" required autocomplete="current-password"></label>
      <div class="row"><button class="btn primary" value="in">Sign in</button><button class="btn" value="up">Create a login</button><button class="btn quiet" type="button" id="forgot">Forgot password</button></div></form></section>`
    : `<section><h3>Google and email sign-in</h3><p>Coming soon. For now, accounts are saved on this device.</p></section>`}`;
  if (!(await all("chats", "guest")).length) $("bring").closest("label").hidden = true;
  $("make").onsubmit = (e) => { e.preventDefault(); attempt(e.submitter, async () => {
    if (mine.length >= 10) throw new Error("You can have up to 10 accounts.");
    const a = acc.create($("newname").value, document.querySelector("[name=face]:checked").value, user?.uid);
    if (user) { try { await cloud.saveAccount(a, acc.settings(a.id)); } catch (err) { acc.forget(a.id); throw err; } }
    if ($("bring").checked) await moveAll("guest", a.id);
    go(a.id);
  }); };
  if ($("out")) $("out").onclick = (e) => attempt(e.target, async () => { if (acc.current().uid) acc.use("guest"); await cloud.signOut(); user = null; await show(); });
  if ($("gone")) $("gone").onclick = (e) => { if (confirm(`Delete the login ${user.email} and all of its accounts? The chats saved in them on this device are deleted too. This can't be undone.`)) attempt(e.target, async () => {
    const ids = mine.filter((a) => a.uid).map((a) => a.id); await cloud.removeLogin();
    for (const id of ids) { await removeAll(id); acc.forget(id); } user = null; await show();
  }); };
  if ($("google")) {
    $("google").onclick = (e) => attempt(e.target, async () => { await cloud.google(); await show(); });
    $("login").onsubmit = (e) => { e.preventDefault(); const up = e.submitter?.value === "up"; attempt(e.submitter, async () => { await cloud[up ? "signUp" : "signIn"]($("email").value, $("password").value); await show(); }); };
    $("forgot").onclick = (e) => attempt(e.target, async () => { if (!$("email").value) throw new Error("Type your email first."); await cloud.reset($("email").value); problem("If that email has a login, a link to change the password is on its way."); });
  }
}
function verify() {
  view.innerHTML = `<h2>Check your email</h2><p>We sent a link to <b>${esc(user.email)}</b>. Open it, then come back here. If you can't find it, look in spam.</p><div class="row"><button class="btn primary" id="done">I opened the link</button><button class="btn" id="again">Send it again</button><button class="btn quiet" id="out">Sign out</button></div>`;
  $("done").onclick = (e) => attempt(e.target, async () => { if (!(await cloud.checkVerified())) throw new Error("Your email isn't confirmed yet. Open the link in the email first."); await show(); });
  $("again").onclick = (e) => attempt(e.target, async () => { await cloud.resend(); problem("Sent. It can take a minute."); });
  $("out").onclick = (e) => attempt(e.target, async () => { await cloud.signOut(); user = null; await show(); });
}
view.addEventListener("click", (e) => {
  const pick = e.target.closest("[data-pick]"), drop = e.target.closest("[data-drop]");
  if (pick) go(pick.dataset.pick);
  if (drop) {
    const a = acc.list().find((x) => x.id === drop.dataset.drop);
    if (confirm(`Delete ${a.name} and all of its chats? This can't be undone.`)) attempt(drop, async () => { if (a.uid) await cloud.removeAccount(a.id); await removeAll(a.id); acc.forget(a.id); await show(); });
  }
});
show().catch((e) => problem(cloud.explain(e)));
