import assert from "node:assert/strict";
import test from "node:test";
import { repairMojibakeData, repairMojibakeText } from "./textEncoding.js";

const sequence = (...codePoints) => String.fromCharCode(...codePoints);

test("repairs known mojibake sequences without changing valid Unicode", () => {
  const corrupted = [
    `Fashion ${sequence(0xe2, 0x20ac, 0x2013)} Men`,
    `${sequence(0xe2, 0x201a, 0x00b9)}499`,
    `We${sequence(0xe2, 0x20ac, 0x2122)}ll`,
    `${sequence(0xe2, 0x20ac, 0x201c)}quoted${sequence(0xe2, 0x20ac, 0x009d)}`,
    sequence(0xe2, 0x20ac, 0x2014),
    sequence(0xe2, 0x20ac, 0x00a2),
    sequence(0xe2, 0x2020, 0x2019),
    sequence(0xe2, 0x0153, 0x201c),
    sequence(0x00c3, 0x00d7),
    sequence(0x00c2, 0x00b7),
  ].join("|");

  assert.equal(
    repairMojibakeText(corrupted),
    "Fashion – Men|₹499|We’ll|“quoted”|—|•|→|✓|×|·",
  );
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
      category: "Fashion – Men",
      items: [{ name: "₹499" }],
    },
  );
});
