const REPAIRS = [
  ["\u00e2\u201a\u00b9", "\u20b9"], ["\u00e2\u20ac\u2013", "\u2013"], ["\u00e2\u20ac\u201c", "\u2013"],
  ["\u00e2\u20ac\u2014", "\u2014"], ["\u00e2\u20ac\u201d", "\u2014"], ["\u00e2\u20ac\u2122", "'"],
  ["\u00e2\u20ac\u0153", "\u0022"], ["\u00e2\u20ac\u009d", "\u0022"], ["\u00e2\u20ac\u00a2", "\u2022"],
  ["\u00e2\u2020\u2019", "\u2192"], ["\u00e2\u2020\u0090", "\u2190"], ["\u00e2\u2020\u0091", "\u2191"],
  ["\u00e2\u2020\u0093", "\u2193"],
  ["\u00e2\u0153\u201c", "\u2713"], ["\u00e2\u02dc\u2026", "\u2605"], ["\u00e2\u20ac\u00a6", "\u2026"],
  ["\u00e2\u20ac\u00ba", "\u203a"], ["\u00e2\u02c6\u2019", "\u2212"], ["\u00c2\u00b7", "\u00b7"], ["\u00c3\u2014", "\u00d7"], ["\u00c3\u00d7", "\u00d7"],
];

export function repairMojibakeText(value) {
  if (typeof value !== "string") return value;
  return REPAIRS.reduce((text, [broken, correct]) => text.split(broken).join(correct), value);
}

export function repairMojibakeData(value) {
  if (typeof value === "string") return repairMojibakeText(value);
  if (Array.isArray(value)) return value.map(repairMojibakeData);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [repairMojibakeText(key), repairMojibakeData(entry)]));
  }
  return value;
}

