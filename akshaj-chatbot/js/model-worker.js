// Runs the language model inside the visitor's own browser, off the main thread so the page stays smooth.
import { pipeline, env, TextStreamer, InterruptableStoppingCriteria } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.4.0/dist/transformers.min.js";

env.allowLocalModels = false;
env.backends.onnx.wasm.wasmPaths = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/";

const stopper = new InterruptableStoppingCriteria();
let generator = null;

async function gpuKind() {
  try {
    const adapter = await navigator.gpu?.requestAdapter();
    if (!adapter) return null;
    return adapter.features.has("shader-f16") ? "q4f16" : "q4";
  } catch { return null; }
}

async function load({ id, revision, needsGpu, backup }) {
  const files = new Map();
  const progress_callback = (p) => {
    if (p.status !== "progress" || !p.total) return;
    files.set(p.file, p);
    let loaded = 0, total = 0;
    for (const f of files.values()) { loaded += f.loaded; total += f.total; }
    postMessage({ type: "progress", loaded, total });
  };
  if (generator) { await generator.dispose(); generator = null; }

  const start = async (id, revision, device, dtype) => {
    const g = await pipeline("text-generation", id, { revision, device, dtype, progress_callback });
    postMessage({ type: "warming" });
    await g("Hi", { max_new_tokens: 1 });   // builds the GPU programs now, and proves this device really works
    return g;
  };

  const gpu = await gpuKind();
  if (gpu) {
    try { generator = await start(id, revision, "webgpu", gpu); return "graphics chip"; }
    catch (e) { console.warn("The graphics chip couldn't run the model:", e); if (needsGpu) throw e; }
  }
  if (needsGpu) throw new Error("This model needs a browser that can use your graphics chip (WebGPU).");
  files.clear();
  generator = await start(backup.id, backup.revision, "wasm", "q8");   // a lighter model that a processor can handle
  return "processor";
}

async function chat({ messages, maxTokens, think }) {
  stopper.reset();
  let tokens = 0, first = 0;
  const streamer = new TextStreamer(generator.tokenizer, {
    skip_prompt: true, skip_special_tokens: true,
    callback_function: (text) => postMessage({ type: "text", text }),
    token_callback_function: () => { tokens++; first ||= performance.now(); },
  });
  await generator(messages, {
    max_new_tokens: maxTokens, do_sample: true, temperature: 0.6, top_p: 0.9, top_k: 20, repetition_penalty: 1.05,
    streamer, stopping_criteria: stopper, tokenizer_encode_kwargs: { enable_thinking: Boolean(think) },
  });
  const secs = (performance.now() - first) / 1000;
  return { speed: tokens > 1 && secs > 0 ? (tokens - 1) / secs : 0, cut: tokens >= maxTokens };
}

onmessage = async ({ data }) => {
  if (data.type === "stop") return stopper.interrupt();
  try {
    if (data.type === "load") postMessage({ type: "ready", device: await load(data) });
    if (data.type === "chat") postMessage({ type: "done", ...(await chat(data)) });
  } catch (e) {
    postMessage({ type: "error", during: data.type, message: String(e?.message || e) });
  }
};
