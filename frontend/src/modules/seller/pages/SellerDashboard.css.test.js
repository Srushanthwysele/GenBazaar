import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("mobile seller dashboard KPI values use a compact type size", () => {
  const css = readFileSync(new URL("./SellerDashboard.css", import.meta.url), "utf8");
  const mobileRules = css.match(/@media \(max-width: 600px\) \{([\s\S]*?)\n\}/);
  assert.ok(mobileRules, "mobile dashboard styles should exist");

  const kpiRule = mobileRules[1].match(/\.seller-dashboard-kpi-value\s*\{([^}]*)\}/);
  assert.ok(kpiRule, "mobile KPI value styles should exist");

  const fontSize = kpiRule[1].match(/font-size:\s*(\d+)px/);
  assert.ok(fontSize, "mobile KPI values should set a fixed font size");
  assert.ok(Number(fontSize[1]) < 22, "mobile KPI font size should be below the desktop minimum");
});
