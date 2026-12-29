import assert from "node:assert/strict";
import test from "node:test";
import {
  formatIndiaDate,
  getSellerDashboardRange,
  isValidSellerDashboardRange,
} from "./sellerDashboardDates.js";

test("dashboard date presets use India calendar boundaries", () => {
  const now = new Date("2026-12-27T19:00:00.000Z");

  assert.equal(formatIndiaDate(now), "2026-12-28");
  assert.deepEqual(getSellerDashboardRange("today", now), {
    from: "2026-12-28",
    to: "2026-12-28",
  });
  assert.deepEqual(getSellerDashboardRange("yesterday", now), {
    from: "2026-12-27",
    to: "2026-12-27",
  });
  assert.deepEqual(getSellerDashboardRange("last7", now), {
    from: "2026-12-22",
    to: "2026-12-28",
  });
});

test("month presets handle year boundaries and leap-year calendar dates", () => {
  const yearEnd = new Date("2027-01-01T01:00:00.000Z");
  const leapDay = new Date("2024-03-01T06:00:00.000Z");

  assert.deepEqual(getSellerDashboardRange("lastMonth", yearEnd), {
    from: "2026-12-01",
    to: "2026-12-31",
  });
  assert.deepEqual(getSellerDashboardRange("lastMonth", leapDay), {
    from: "2024-02-01",
    to: "2024-02-29",
  });
});

test("custom date range rejects malformed, reversed and future ranges", () => {
  const today = "2026-12-27";

  assert.equal(isValidSellerDashboardRange("2026-12-01", today, today), true);
  assert.equal(isValidSellerDashboardRange("2026-12-30", today, today), false);
  assert.equal(isValidSellerDashboardRange(today, "2026-12-28", today), false);
  assert.equal(isValidSellerDashboardRange("2026-02-30", today, today), false);
});
