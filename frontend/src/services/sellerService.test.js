import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("seller draft storage allowlist excludes password and confirmation values", () => {
  const source = readFileSync(new URL("./sellerService.js", import.meta.url), "utf8");
  const saveDraft = source.slice(source.indexOf("function saveDraft"), source.indexOf("function clearDraft"));
  assert.ok(saveDraft.startsWith("function saveDraft"));
  assert.doesNotMatch(saveDraft, /\bpassword\b|confirmPassword/i);
});
