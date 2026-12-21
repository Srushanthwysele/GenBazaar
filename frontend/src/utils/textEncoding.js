const MOJIBAKE_REPLACEMENTS = [
  ["\u00e2\u20ac\u009d", "\""],
  ["\u00e2\u20ac\u201d", "—"],
  ["\u00e2\u20ac\u201c", "–"],
  ["\u00e2\u20ac\u0153", "\""],
  ["\u00e2\u20ac\u2122", "'"],
  ["\u00e2\u20ac\u2013", "–"],
  ["\u00e2\u20ac\u2014", "—"],
  ["\u00e2\u20ac\u00a2", "•"],
  ["\u00e2\u2020\u0090", "←"],
  ["\u00e2\u2020\u2019", "→"],
  ["\u00e2\u0153\u201c", "✓"],
  ["\u00e2\u02c6\u2019", "−"],
  ["\u00e2\u201a\u00b9", "₹"],
  ["\u00e2\u20ac\u00ba", "›"],
  ["\u00e2\u0153\u00a6", "✦"],
  ["\u00e2\u0153\u00a7", "✧"],
  ["\u00e2\u02dc\u2026", "★"],
  ["\u00e2\u2122\u00a1", "♡"],
  ["\u00e2\u20ac\u00a6", "…"],
  ["\u00c3\u00d7", "×"],
  ["\u00c3\u2014", "×"],
  ["\u00c2\u00b7", "·"],
  ["\u00c2\u00a0", " "],
  ["\u00c2 ", " "],
  ["\u00c2\n", "\n"],
  ["\u00c2\t", "\t"],
];

export function repairMojibakeText(value) {
  if (typeof value !== "string") return value;
  let repaired = value;
  for (const [corrupted, expected] of MOJIBAKE_REPLACEMENTS) {
    repaired = repaired.split(corrupted).join(expected);
  }
  return repaired.replace(/\bFashion\s+[–—−-]\s+(Men|Women)\b/gi, "Fashion - $1");
}

export function repairMojibakeData(value) {
  if (typeof value === "string") return repairMojibakeText(value);
  if (Array.isArray(value)) return value.map(repairMojibakeData);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [
        repairMojibakeText(key),
        repairMojibakeData(entry),
      ]),
    );
  }
  return value;
}
