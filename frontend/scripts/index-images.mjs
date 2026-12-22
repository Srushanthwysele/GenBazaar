import { createHash } from "node:crypto";
import { readdir, readFile, writeFile, stat, rename } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";
import * as runtime from "@huggingface/transformers";
import { loadEncoder } from "../src/modules/customer/visualSearch/clip.js";
import { INDEX_VERSION } from "../src/modules/customer/visualSearch/similarity.js";

const root = resolve("public");
const out = join(root, "catalogue-clip.json");
const local = await stat(join(root, "models/clip/onnx/vision_model_quantized.onnx")).catch(() => null);
runtime.env.localModelPath = resolve("public/models") + sep;
const encode = await loadEncoder(runtime, local ? "clip" : undefined);
const files = (await readdir(join(root,"images/products"), { recursive:true }))
  .filter(file => /[.](webp|jpg|jpeg|png|avif)$/i.test(file)).sort();
const previous = await readFile(out,"utf8").then(JSON.parse).catch(() => null);
// Keep the precomputed remote products when rebuilding bundled local assets.
const images = previous?.version === INDEX_VERSION
  ? Object.fromEntries(Object.entries(previous.images).filter(([url]) => url.startsWith("https://"))) : {};
for (const file of files) {
  const path = join(root, "images/products", file);
  const url = "/" + relative(root,path).split(sep).join("/");
  const stamp = createHash("sha256").update(await readFile(path)).digest("hex").slice(0,16);
  const cached = previous?.version === INDEX_VERSION && previous.images[url];
  images[url] = cached?.stamp === stamp ? cached : { stamp, ...await encode(path) };
  if (Object.keys(images).length % 25 === 0) console.log(Object.keys(images).length, "/", files.length);
}
await writeFile(out + ".tmp", JSON.stringify({version:INDEX_VERSION, images}, (key,value) =>
  typeof value === "number" ? Number(value.toFixed(6)) : value));
await rename(out + ".tmp", out);
console.log("Indexed", files.length, "catalogue images");
