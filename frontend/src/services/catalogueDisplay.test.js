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

test("uses demo products only when the live catalogue request fails", () => {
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
