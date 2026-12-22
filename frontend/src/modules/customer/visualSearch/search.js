import { fashionRow } from "../fashionFilters.js";
let worker;
let releaseTimer;

export function searchable(product) {
  return Boolean(product?.image && product.id != null && product.inStock !== false &&
    product.stock !== 0 && !product.isPurchaseRestricted && product.availability !== "out_of_stock");
}

export function findSimilar(image, products, onProgress, signal) {
  const unique = new Map();
  for (const product of products) {
    if (!searchable(product) || unique.has(product.image)) continue;
    unique.set(product.image, {
      url: product.image,
      revision: product.updatedAt || product.updated_at || "",
      category: product.categoryId || product.category,
      type: fashionRow(product)?.attrs.category?.[0] || product.productType,
    });
  }
  if (!unique.size) return Promise.resolve([]);
  clearTimeout(releaseTimer);
  worker ??= new Worker(new URL("./search.worker.js", import.meta.url), {type:"module"});
  return new Promise((resolve, reject) => {
    function terminate() {
      worker?.terminate();
      worker = null;
    }
    function cancel() {
      terminate();
      reject(new DOMException("Search cancelled", "AbortError"));
    }
    function finish(error, urls) {
      signal.removeEventListener("abort", cancel);
      if (error) {
        terminate();
        reject(new Error(error));
      } else {
        worker.onmessage = null;
        worker.onerror = null;
        releaseTimer = setTimeout(terminate, 120000);
        resolve(urls);
      }
    }
    signal.addEventListener("abort", cancel, {once:true});
    worker.onerror = () => finish("Could not start image search. Please try again.");
    worker.onmessage = ({data}) => {
      if (data.message) onProgress(data.message);
      else finish(data.error, data.urls);
    };
    worker.postMessage({ image, sources:[...unique.values()] });
  });
}
