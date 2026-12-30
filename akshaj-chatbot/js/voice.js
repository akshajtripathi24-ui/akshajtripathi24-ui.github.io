// Reading answers aloud, and talking instead of typing. Both use what's built into the browser.
import { parse } from "./markdown.js";
export const canSpeak = "speechSynthesis" in globalThis;
export const canListen = "SpeechRecognition" in globalThis || "webkitSpeechRecognition" in globalThis;
export const spoken = (text) => parse(text).map((b) => (b.type === "code" ? "Here's some code." : b.type === "table" ? "Here's a table." : b.type === "list" ? b.items.map((i) => i.text).join(". ") : b.text || "")).join(". ").replace(/[*_`#~]/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\.\s*\./g, ".");
let reading = null;
export function speak(text, onEnd) {
  const again = reading === text; hush();
  if (again) return false;
  reading = text;
  const parts = spoken(text).match(/[^.!?\n]+[.!?\n]*/g) || [];   // short pieces, because Chrome stops long ones
  parts.forEach((p, i) => { const u = new SpeechSynthesisUtterance(p); if (i === parts.length - 1) u.onend = () => { if (reading === text) { reading = null; onEnd?.(); } }; speechSynthesis.speak(u); });
  return true;
}
export function hush() { reading = null; if (canSpeak) speechSynthesis.cancel(); }
export function listen({ onText, onEnd, onError }) {
  const R = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition, r = new R();
  r.lang = navigator.language || "en-US"; r.interimResults = true; r.continuous = true;
  r.onresult = (e) => onText([...e.results].map((x) => x[0].transcript).join(""));
  r.onerror = (e) => { if (!["aborted", "no-speech"].includes(e.error)) onError(e.error === "not-allowed" ? "Allow the microphone in your browser first." : "I couldn't hear that. Try again."); };
  r.onend = onEnd; r.start();
  return () => r.stop();
}
