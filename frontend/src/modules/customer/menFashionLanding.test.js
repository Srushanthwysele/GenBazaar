import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { MEN_FASHION_LANDING } from "./menFashionLanding.js";

const publicDirectory = fileURLToPath(new URL("../../../public/", import.meta.url));

test("men's fashion landing page references existing local images", () => {
  const imagePaths = [
    ...MEN_FASHION_LANDING.hero.images.map((image) => image.src),
    ...MEN_FASHION_LANDING.sections.flatMap((section) => section.items.map((item) => item.image)),
  ];

  for (const imagePath of imagePaths) {
    assert.ok(existsSync(join(publicDirectory, imagePath.slice(1))), `Missing landing image: ${imagePath}`);
  }
});
