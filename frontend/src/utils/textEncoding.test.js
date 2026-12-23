import assert from "node:assert/strict";
import test from "node:test";
import { repairMojibakeData, repairMojibakeText } from "./textEncoding.js";

const sequence = (...codePoints) => String.fromCharCode(...codePoints);

test("repairs mojibake, normalizes fashion categories, and preserves other Unicode", () => {
  const corrupted = [
    `Fashion ${sequence(0xe2, 0x20ac, 0x2013)} Men`,
    `Fashion ${sequence(0xe2, 0x20ac, 0x201c)} Women`,
    `${sequence(0xe2, 0x201a, 0x00b9)}499`,
    `We${sequence(0xe2, 0x20ac, 0x2122)}ll`,
    `${sequence(0xe2, 0x20ac, 0x0153)}quoted${sequence(0xe2, 0x20ac, 0x009d)}`,
    sequence(0xe2, 0x20ac, 0x2014),
    sequence(0xe2, 0x20ac, 0x201d),
    sequence(0xe2, 0x20ac, 0x00a2),
    sequence(0xe2, 0x2020, 0x2019),
    sequence(0xe2, 0x02c6, 0x2019),
    sequence(0xe2, 0x0153, 0x201c),
    sequence(0x00c3, 0x00d7),
    sequence(0x00c3, 0x2014),
    sequence(0x00c2, 0x00b7),
  ].join("|");

  assert.equal(
    repairMojibakeText(corrupted),
    "Fashion \u2013 Men|Fashion \u2013 Women|\u20b9499|We'll|\"quoted\"|\u2014|\u2014|\u2022|\u2192|\u2212|\u2713|\u00d7|\u00d7|\u00b7",
  );
  assert.equal(repairMojibakeText("Fashion - Women"), "Fashion - Women");
  assert.equal(
    repairMojibakeText("తెలుగు हिन्दी தமிழ்"),
    "తెలుగు हिन्दी தமிழ்",
  );
  assert.equal(repairMojibakeText("A\u00c2B"), "A\u00c2B");
  assert.deepEqual(
    repairMojibakeData({
      category: `Fashion ${sequence(0xe2, 0x20ac, 0x2013)} Men`,
      items: [{ name: `${sequence(0xe2, 0x201a, 0x00b9)}499` }],
    }),
    {
      category: "Fashion \u2013 Men",
      items: [{ name: "₹499" }],
    },
  );
});
