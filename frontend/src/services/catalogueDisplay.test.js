import test from "node:test";
import assert from "node:assert/strict";
import { resolveCatalogueDisplay } from "./catalogueDisplay.js";

test("uses demo products when the successful live catalogue is empty", () => {
  const demoProducts = [{ id: "demo-product" }];

  assert.deepEqual(
    resolveCatalogueDisplay({ status: "success", items: [] }, demoProducts),
    { products: demoProducts, isDemoFallback: true },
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
