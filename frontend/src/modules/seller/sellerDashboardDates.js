export const SELLER_DASHBOARD_PRESETS = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "last7", label: "Last 7 days" },
  { id: "last30", label: "Last 30 days" },
  { id: "thisMonth", label: "This month" },
  { id: "lastMonth", label: "Last month" },
  { id: "last3Months", label: "Last 3 months" },
  { id: "thisYear", label: "This year" },
  { id: "custom", label: "Custom range" },
];

function partsInIndia(date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const value = (type) => parts.find((part) => part.type === type)?.value || "";
  return {
    year: Number(value("year")),
    month: Number(value("month")),
    day: Number(value("day")),
  };
}

export function formatIndiaDate(date) {
  const { year, month, day } = partsInIndia(date);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function dateFromParts(year, month, day) {
  const date = new Date(Date.UTC(year, month - 1, day));
  return formatUtcDate(date);
}

function formatUtcDate(date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

function shiftDate(value, days) {
  const [year, month, day] = value.split("-").map(Number);
  return formatUtcDate(new Date(Date.UTC(year, month - 1, day + days)));
}

function calendarMonth(year, month) {
  const normalizedYear = year + Math.floor((month - 1) / 12);
  const normalizedMonth = ((month - 1) % 12 + 12) % 12 + 1;
  const lastDay = new Date(Date.UTC(normalizedYear, normalizedMonth, 0)).getUTCDate();
  return {
    from: dateFromParts(normalizedYear, normalizedMonth, 1),
    to: dateFromParts(normalizedYear, normalizedMonth, lastDay),
  };
}

export function getSellerDashboardRange(preset, now = new Date()) {
  const { year, month } = partsInIndia(now);
  const today = formatIndiaDate(now);
  switch (preset) {
    case "today":
      return { from: today, to: today };
    case "yesterday": {
      const yesterday = shiftDate(today, -1);
      return { from: yesterday, to: yesterday };
    }
    case "last7":
      return { from: shiftDate(today, -6), to: today };
    case "last30":
      return { from: shiftDate(today, -29), to: today };
    case "thisMonth":
      return { from: `${year}-${String(month).padStart(2, "0")}-01`, to: today };
    case "lastMonth":
      return calendarMonth(year, month - 1);
    case "last3Months":
      return { from: shiftDate(today, -89), to: today };
    case "thisYear":
      return { from: `${year}-01-01`, to: today };
    default:
      return { from: today, to: today };
  }
}

export function isValidSellerDashboardRange(from, to, today = formatIndiaDate(new Date())) {
  const validDate = (value) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return false;
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  };
  return validDate(from) && validDate(to) && from <= to && to <= today;
}
