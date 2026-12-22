export const MODEL = "Xenova/clip-vit-base-patch32";
export const INDEX_VERSION = "clip-b32-q8-v1";

export function normalize(values) {
  let sum = 0;
  for (const value of values) sum += value * value;
  if (!Number.isFinite(sum) || sum === 0) throw new Error("Invalid image embedding");
  const length = Math.sqrt(sum);
  return Array.from(values, value => value / length);
}

// Both vectors are unit length, so the dot product is cosine similarity.
export function cosine(a, b) {
  if (a.length !== b.length) throw new Error("Incompatible image descriptors");
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}

// Centre-weighted RGB histogram supplements CLIP when two styles differ in colour.
export function palette({data, width, height, channels}) {
  const bins = new Float32Array(64);
  const step = Math.max(1, Math.floor(Math.min(width,height) / 96));
  let min = 255, max = 0;
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const i = (y * width + x) * channels;
      const r = data[i], g = data[i+1], b = data[i+2];
      const light = (r + g + b) / 3;
      min = Math.min(min,light);
      max = Math.max(max,light);
      const center = Math.abs(x / width - .5) < .32 && Math.abs(y / height - .5) < .36;
      bins[(r >> 6) * 16 + (g >> 6) * 4 + (b >> 6)] += center ? 3 : 1;
    }
  }
  return max - min < 8 ? null : normalize(bins.map(Math.sqrt));
}

export function rankImages(query, entries, metadata = new Map()) {
  if (!query.colour) return [];
  const scores = [];
  for (const [url, descriptor] of entries) {
    const semantic = cosine(query.vector, descriptor.vector);
    if (semantic < 0.65) continue;
    const colour = descriptor.colour ? cosine(query.colour, descriptor.colour) : 0;
    scores.push({url, score: semantic * 0.93 + colour * 0.07, semantic});
  }
  scores.sort((a,b) => b.score - a.score);
  if (!scores.length || scores[0].semantic < 0.72) return [];
  // When the closest photo is convincing, favour matching product types
  // over coincidentally similar studio backgrounds or model poses.
  const best = scores[0];
  const anchor = metadata.get(best.url);
  if (anchor && best.semantic >= 0.8) {
    for (const item of scores) {
      const other = metadata.get(item.url);
      if (!other || item === best) continue;
      if (anchor.type && other.type === anchor.type) continue;
      if (anchor.category && other.category && anchor.category !== other.category) item.score -= 0.09;
      else if (anchor.type && other.type) item.score -= 0.045;
    }
    scores.sort((a,b) => b.score - a.score);
  }
  const cutoff = Math.min(0.78, scores[0].score - 0.09);
  return scores.filter(item => item.score >= cutoff).slice(0,36).map(item => item.url);
}
