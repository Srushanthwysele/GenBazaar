import test from "node:test";
import assert from "node:assert/strict";
import { normalize, cosine, rankImages, palette } from "./similarity.js";
import { readFile } from "node:fs/promises";

test("cosine is independent of scale; blank images return no matches", () => {
  assert.equal(cosine(normalize([0,2]),normalize([0,8])),1);
  assert.equal(cosine(normalize([2,0]),normalize([0,8])),0);
  assert.equal(palette({width:2,height:2,channels:3,data:new Uint8Array(12)}),null);
  assert.deepEqual(rankImages({ colour:null },[]),[]);
  assert.deepEqual(rankImages({vector:[0,1],colour:[1]},[["a",{vector:[1,0],colour:[1]}]]),[]);
});

test("catalogue vectors are normalized, correspond to photos and retrieve their source", async () => {
  const { images, version } = JSON.parse(await readFile(new URL("../../../../public/catalogue-clip.json",import.meta.url)));
  const entries = Object.entries(images);
  assert.ok(version && entries.length);
  for (const [url, descriptor] of entries) {
    assert.equal(descriptor.vector.length,512);
    assert.ok(Math.abs(cosine(descriptor.vector, descriptor.vector)-1) < 0.0001);
    const matches = rankImages(descriptor, entries);
    assert.ok(matches.includes(url),url);
  }
});
