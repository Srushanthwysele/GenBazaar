import { loadEncoder } from "./clip.js";
import { INDEX_VERSION, rankImages } from "./similarity.js";

const runtimeUrl = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js";
const index = new Map();
let encoder;
let catalogue;
const report = message => self.postMessage({ message });

async function readIndex() {
  // A freshly deployed store can build the index incrementally if the
  // precomputed demo index has not been generated yet.
  try {
    const res = await fetch("/catalogue-clip.json");
    if (!res.ok) return;
    const data = await res.json();
    if (data.version !== INDEX_VERSION) return;
    for (const [url, entry] of Object.entries(data.images)) index.set(url, entry);
  } catch {
    // A missing index is recoverable from the catalogue photos.
  }
}

async function setup() {
  report("Loading the image model...");
  const runtime = await import(/* @vite-ignore */ runtimeUrl);
  const {env} = runtime;
  env.localModelPath = "/models/";
  env.useBrowserCache = true;
  env.backends.onnx.wasm.numThreads = 1;
  const local = await fetch("/models/clip/config.json").then(r => r.json()).catch(() => null);
  env.allowLocalModels = Boolean(local);
  return loadEncoder(runtime, local ? "clip" : undefined, event => {
    if (event.status === "progress" && event.file?.endsWith(".onnx") && event.progress) {
      report("Loading image model " + Math.round(event.progress) + "%");
    }
  });
}

async function search({ image, sources }) {
  catalogue ??= readIndex();
  encoder ??= setup();
  const encode = await encoder;
  report("Analysing your photo...");
  const query = await encode(image);
  if (!query.colour) return [];
  await catalogue;
  const entries = new Map();
  const missing = sources.filter(({url,revision}) => {
    const entry = index.get(url);
    if (!entry || (revision && entry.revision !== revision)) {
      index.delete(url);
      return true;
    }
    return false;
  });
  let cache;
  if (missing.length) {
    try { cache = await self.caches?.open(INDEX_VERSION); }
    catch { /* Private browsing may restrict persistent storage. */ }
  }
  for (const [i, {url, revision}] of missing.entries()) {
    report("Preparing catalogue photos " + (i + 1) + " of " + missing.length);
    try {
      const key = new URL(url, self.location.origin);
      if (key.protocol.startsWith("http")) key.searchParams.set("dm-image-version",revision);
      const stored = cache && key.protocol.startsWith("http") && await cache.match(key).catch(() => null);
      let entry;
      if (stored) entry = await stored.json();
      else {
        const response = await fetch(url);
        if (!response.ok) continue;
        entry = await encode(await response.blob());
        if (cache && key.protocol.startsWith("http")) {
          await cache.put(key, new Response(JSON.stringify(entry))).catch(() => {});
        }
      }
      index.set(url, { ...entry, revision });
    } catch {
      // An individual missing or cross-origin photo cannot invalidate other products.
    }
  }
  for (const {url} of sources) {
    const entry = index.get(url);
    if (entry?.vector) entries.set(url, entry);
  }
  if (!entries.size && sources.length) throw new Error("No readable catalogue images");
  return rankImages(query, entries, new Map(sources.map(item => [item.url, item])));
}

self.onmessage = async event => {
  try {
    const urls = await search(event.data);
    self.postMessage({urls});
  } catch (error) {
    encoder = null;
    console.error("Visual search:", error.message);
    self.postMessage({error:"Image search could not load. Check your connection and try again."});
  }
};
