import assert from "node:assert/strict";
import test from "node:test";
import { resolveApiBaseUrl } from "./api.js";
import { getCatalogue } from "./productService.js";

test("production requires a configured public HTTPS API", () => {
  for (const value of ["", "http://localhost:3000/api/v1", "https://127.0.0.1", "http://example.test"]) {
    assert.equal(resolveApiBaseUrl(value, true), "");
  }
  assert.equal(resolveApiBaseUrl("https://example.test/", true), "https://example.test/api/v1");
  assert.equal(resolveApiBaseUrl("https://example.test/api/v1/", true), "https://example.test/api/v1");
  assert.equal(resolveApiBaseUrl("http://localhost:3000/api/v1", false), "http://localhost:3000/api/v1");
});

test("the full catalogue includes later pages and rejects incomplete responses", async () => {
  const products = await getCatalogue(async ({ page }) => ({ page, totalPages: 2, items: [{ id: page }] }));
  assert.deepEqual(products.map(p => p.id), [1, 2]);
  await assert.rejects(getCatalogue(async () => "<html>Unavailable</html>"));
  await assert.rejects(getCatalogue(async ({ page }) => {
    if (page === 2) throw new Error("offline");
    return { page, totalPages: 2, items: [{ id: 1 }] };
  }), /offline/);
});
