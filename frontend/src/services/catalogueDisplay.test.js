import test from "node:test";
import assert from "node:assert/strict";
import { resolveCatalogueDisplay } from "./catalogueDisplay.js";

test("uses demo products for an empty successful catalogue only when fallback is enabled", () => {
  const demoProducts = [{ id: "demo-product" }];

  assert.deepEqual(
    resolveCatalogueDisplay({ status: "success", items: [] }, demoProducts, true),
    { products: demoProducts, isDemoFallback: true },
  );
  assert.deepEqual(
    resolveCatalogueDisplay({ status: "success", items: [] }, demoProducts),
    { products: [], isDemoFallback: false },
  );
});

test("prefers live products when the catalogue contains listings", () => {
  const liveProducts = [{ id: "live-product" }];

  assert.deepEqual(
    resolveCatalogueDisplay({ status: "success", items: liveProducts }, [
      { id: "demo-product" },
    ]),
    { products: liveProducts, isDemoFallback: false },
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

test("demo mode always uses the complete demo catalogue, including during loading and with API products", () => {
  const demo = [{ id: 1, isDemoListing: true }];
  const live = [{ id: "live" }];
  assert.deepEqual(resolveCatalogueDisplay({ status: "success", items: [] }, demo, true),
    { products: demo, isDemoFallback: true });
  assert.deepEqual(resolveCatalogueDisplay({ status: "success", items: live }, demo, true),
    { products: demo, isDemoFallback: true });
  assert.deepEqual(resolveCatalogueDisplay({ status: "loading", items: [] }, demo, true),
    { products: demo, isDemoFallback: true });
});
