// The two ways to run the model: inside this browser, or with Ollama on this computer.
export const BROWSER_MODELS = [
  { key: "fast", title: "Fast", id: "onnx-community/Qwen3.5-0.8B-Text-ONNX", revision: "25cdf33f386b487a25f3d743e86442517bdb77ff",
    about: "Qwen3.5 0.8B, on your graphics chip. About a 0.5 GB download, once.",
    backup: { id: "onnx-community/Qwen3-0.6B-ONNX", revision: "79346d370dfae34801d26993fda9ae2372900fd0",
      about: "Qwen3 0.6B, on your processor. About a 0.6 GB download, once. Answers can take a while." } },
  { key: "smart", title: "Smarter", id: "onnx-community/Qwen3.5-2B-ONNX", revision: "315216e893038beefcc6eba41ac168913dd0d879", needsGpu: true,
    about: "Qwen3.5 2B. About a 1.5 GB download, once. Needs a graphics chip, and it's slower on a basic one." },
];

export function browserEngine(model) {
  const worker = new Worker(new URL("./model-worker.js", import.meta.url), { type: "module" });
  let handlers = {};
  worker.onmessage = ({ data }) => handlers[data.type]?.(data);
  worker.onerror = (e) => handlers.error?.({ message: e.message || "The model stopped working." });
  const run = (message, on) => new Promise((ok, fail) => {
    handlers = { ...on, ready: ok, done: ok, error: (d) => fail(new Error(d.message)) };
    worker.postMessage(message);
  });
  return {
    room: 6000, label: model.title, images: false,
    async load(onProgress) {
      const { device } = await run({ type: "load", id: model.id, revision: model.revision, needsGpu: model.needsGpu, backup: model.backup },
        { progress: (d) => onProgress(d.loaded, d.total), warming: () => onProgress(1, 1) });
      this.label = `${model.title} model on your ${device}`;
      this.slow = device === "processor";
      if (this.slow) this.room = 3000;
    },
    async chat(messages, { think, max, onText, onThink = () => {} }) {
      let all = "", sent = 0, thinking = think;   // with thinking on, everything before </think> is the model's notes
      const r = await run({ type: "chat", messages: messages.map(({ role, content }) => ({ role, content })), think, maxTokens: max || (think ? 1500 : 700) }, { text: (d) => {
        all += d.text;
        if (!thinking) { onText(all.slice(sent)); sent = all.length; return; }
        const end = all.indexOf("</think>");
        if (end >= 0) { onThink(all.slice(0, end).replace("<think>", "").trim()); sent = end + 8; thinking = false; onText(all.slice(sent).trimStart()); sent = all.length; }
        else onThink(all.replace("<think>", "").trimStart());
      } });
      return r;
    },
    stop: () => worker.postMessage({ type: "stop" }),
    close: () => worker.terminate(),
  };
}

export function laptopEngine(model) {
  let abort;
  const post = (body, signal) => fetch("http://localhost:11434/api/chat", { method: "POST", signal, body: JSON.stringify({ model: model.id, ...body }) });
  return {
    room: 18000, label: `${model.title} model on this computer`, images: true,
    async load() {   // an empty chat loads the model into memory
      const r = await post({ messages: [], stream: false });
      if (!r.ok) throw new Error((await r.json()).error || "Ollama couldn't start the model.");
    },
    async chat(messages, { think, max, onText, onThink = () => {} }) {
      abort = new AbortController();
      let notes = "";
      try {
        const r = await post({ think: Boolean(think), options: { num_predict: max || (think ? 1500 : 2500) }, messages: messages.map(({ images, ...m }) => (images?.length ? { ...m, images: images.map((u) => u.split(",")[1]) } : m)) }, abort.signal);
        if (!r.ok) throw new Error((await r.json()).error || "Ollama couldn't answer.");
        const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
        let rest = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) return {};
          const lines = (rest + value).split("\n");
          rest = lines.pop();
          for (const line of lines.filter(Boolean)) {
            const d = JSON.parse(line);
            if (d.error) throw new Error(d.error);
            if (d.message?.thinking) onThink(notes += d.message.thinking);
            if (d.message?.content) onText(d.message.content);
            if (d.done) return { speed: d.eval_count / (d.eval_duration / 1e9), cut: d.done_reason === "length" };
          }
        }
      } catch (e) { if (e.name === "AbortError") return {}; throw e; }
    },
    stop: () => abort?.abort(),
    close() {},
  };
}
