// Signing in with Google or email, using Firebase. One email can hold several accounts.
import config from "./firebase-config.js";
const SDK = "https://www.gstatic.com/firebasejs/13.5.1/";
export const ready = Boolean(config);
let starting = null;
const start = () => starting ??= (async () => {
  if (!config) throw new Error("Email sign-in isn't switched on yet.");
  const [A, U, D] = await Promise.all(["app", "auth", "firestore"].map((m) => import(`${SDK}firebase-${m}.js`)));
  const app = A.initializeApp(config), auth = U.initializeAuth(app, { persistence: [U.indexedDBLocalPersistence, U.browserLocalPersistence] }), db = D.getFirestore(app);
  if (config.emulator) { U.connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true }); D.connectFirestoreEmulator(db, "127.0.0.1", 8080); }
  await auth.authStateReady();
  return { U, D, auth, db };
})();
export async function user() { return (await start()).auth.currentUser; }
export async function google() { const { U, auth } = await start(); return U.signInWithPopup(auth, new U.GoogleAuthProvider(), U.browserPopupRedirectResolver); }
export async function signUp(email, password) { const { U, auth } = await start(); await U.createUserWithEmailAndPassword(auth, email, password); await U.sendEmailVerification(auth.currentUser); }
export async function signIn(email, password) { const { U, auth } = await start(); await U.signInWithEmailAndPassword(auth, email, password); }
export async function resend() { const { U, auth } = await start(); await U.sendEmailVerification(auth.currentUser); }
export async function reset(email) { const { U, auth } = await start(); await U.sendPasswordResetEmail(auth, email); }
export async function signOut() { const { U, auth } = await start(); await U.signOut(auth); }
export async function checkVerified() { const { auth } = await start(); await auth.currentUser.reload(); await auth.currentUser.getIdToken(true); return auth.currentUser.emailVerified; }
const place = ({ D, db, auth }, id) => D.doc(db, "users", auth.currentUser.uid, "accounts", id);
export async function accounts() {
  const s = await start(), all = await s.D.getDocs(s.D.collection(s.db, "users", s.auth.currentUser.uid, "accounts"));
  return all.docs.map((d) => ({ id: d.id, ...d.data() }));
}
export async function saveAccount(a, settings) {
  const s = await start();
  if (s.auth.currentUser?.uid !== a.uid) throw new Error("Sign in again to save online.");
  await s.D.setDoc(place(s, a.id), { name: a.name, emoji: a.emoji, settings });
}
export async function removeAccount(id) { const s = await start(); await s.D.deleteDoc(place(s, id)); }
export async function removeLogin() {
  const s = await start();
  for (const a of await accounts()) await removeAccount(a.id);
  await s.U.deleteUser(s.auth.currentUser);
}
export function explain(e) {
  return ({ "auth/invalid-credential": "That email and password don't match.", "auth/wrong-password": "That email and password don't match.", "auth/user-not-found": "That email and password don't match.", "auth/email-already-in-use": "That email already has a login. Use Sign in instead.", "auth/weak-password": "Use a longer password (at least 8 characters).",
    "auth/invalid-email": "That doesn't look like an email address.", "auth/popup-closed-by-user": "The Google window was closed before you finished.", "auth/popup-blocked": "Your browser blocked the Google window. Allow pop-ups, then try again.",
    "auth/too-many-requests": "Too many tries. Wait a few minutes, then try again.", "auth/network-request-failed": "Check your internet, then try again.", "auth/requires-recent-login": "Sign out, sign in again, then delete it.",
    "auth/operation-not-allowed": "This way of signing in isn't switched on yet." })[e.code] || e.message;
}
