// Runs Python here in the browser with Pyodide, away from the page. It's stopped by ending this worker.
import { loadPyodide } from "https://cdn.jsdelivr.net/npm/pyodide@314.0.8/pyodide.mjs";
const ready = loadPyodide({ indexURL: "https://cdn.jsdelivr.net/npm/pyodide@314.0.8/" });
onmessage = async ({ data }) => {
  try {
    const py = await ready;
    postMessage({ type: "started" });
    let size = 0;
    const print = (s) => { size += s.length; if (size < 100000) postMessage({ type: "out", text: s + "\n" }); };
    const lines = data.input ? data.input.split("\n") : [];
    py.setStdin({ stdin: () => (lines.length ? lines.shift() + "\n" : null) });
    py.setStdout({ batched: print }); py.setStderr({ batched: print });
    const result = await py.runPythonAsync(data.code, { globals: py.toPy({ __name__: "__main__" }) });
    postMessage({ type: "done", text: result === undefined || result === null ? "" : String(result) });
  } catch (e) {
    const m = String(e.message || e).trim().split("\n");
    const at = m.findIndex((l) => l.includes('File "<exec>"'));
    postMessage({ type: "failed", text: (at > 0 ? m.slice(at) : m.slice(-6)).join("\n").replaceAll('File "<exec>", ', "") });
  }
};
