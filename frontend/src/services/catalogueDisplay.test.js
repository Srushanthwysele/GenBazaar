import test from "node:test";
import assert from "node:assert/strict";
import { resolveCatalogueDisplay } from "./catalogueDisplay.js";

test("keeps a successful empty catalogue empty instead of substituting demo products", () => {
  const demoProducts = [{ id: "demo-product" }];

  assert.deepEqual(
    resolveCatalogueDisplay({ status: "success", items: [] }, demoProducts),
    { products: [], isDemoFallback: false },
  );
});

test("keeps a failed request distinct from an empty catalogue and labels fallback products", () => {
  const demoProducts = [{ id: "demo-product" }];

  assert.deepEqual(
    resolveCatalogueDisplay({ status: "error", items: [] }, demoProducts),
    { products: demoProducts, isDemoFallback: true },
  );
});

test("does not display products while the live catalogue is loading", () => {
  assert.deepEqual(
    resolveCatalogueDisplay({ status: "loading", items: [] }, [
      { id: "demo-product" },
    ]),
    { products: [], isDemoFallback: false },
  );
});

test("demo mode restores the original catalogue when the API has no listings and prioritizes live inventory", () => {
  const demo = [{ id: 1, isDemoListing: true }];
  const live = [{ id: "live" }];
  assert.deepEqual(resolveCatalogueDisplay({ status: "success", items: [] }, demo, true),
    { products: demo, isDemoFallback: true });
  assert.deepEqual(resolveCatalogueDisplay({ status: "success", items: live }, demo, true),
    { products: live, isDemoFallback: false });
});
