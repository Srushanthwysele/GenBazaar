import test from "node:test";
import assert from "node:assert/strict";
import { mapStorefrontCategories } from "./storefrontCategoryMapper.js";

test("maps active backend category hierarchy using persisted names and slugs", () => {
  const categories = mapStorefrontCategories(
    [
      {
        id: "electronics-id",
        name: "Electronics",
        slug: "electronics",
        parentId: null,
        displayOrder: 1,
        imageUrl: null,
      },
      {
        id: "mobile-id",
        name: "Mobiles",
        slug: "mobiles",
        parentId: null,
        displayOrder: 0,
        imageUrl: "/media/mobiles.png",
      },
      {
        id: "phone-id",
        name: "Smartphones",
        slug: "smartphones",
        parentId: "mobile-id",
        displayOrder: 0,
        imageUrl: null,
      },
    ],
    [{ id: "electronics", image: "/assets/electronics.png" }],
  );

  assert.deepEqual(categories.map(({ id, name }) => [id, name]), [
    ["mobiles", "Mobiles"],
    ["electronics", "Electronics"],
  ]);
  assert.equal(categories[0].backendId, "mobile-id");
  assert.equal(categories[0].image, "/media/mobiles.png");
  assert.deepEqual(categories[0].subcategories, ["Smartphones"]);
  assert.equal(categories[1].image, "/assets/electronics.png");
});

test("does not substitute static categories when the backend returns no categories", () => {
  assert.deepEqual(
    mapStorefrontCategories([], [{ id: "mobiles", name: "Mobiles" }]),
    [],
  );
});
