export const WHEEL_META = {
  2: { wheels: 2, zone: "ZONE A", code: "2W", label: "Two-Wheeler", desc: "Motorcycles & scooters", prefix: "A", angle: 0 },
  3: { wheels: 3, zone: "ZONE B", code: "3W", label: "Three-Wheeler", desc: "Auto rickshaws & trikes", prefix: "B", angle: -120 },
  4: { wheels: 4, zone: "ZONE C", code: "4W", label: "Four-Wheeler", desc: "Cars, SUVs & vans", prefix: "C", angle: -240 }
};

export function getWheelMeta(wheelCount) {
  return WHEEL_META[Number(wheelCount)] || {
    wheels: Number(wheelCount) || 0,
    zone: "ZONE S",
    code: `${wheelCount}W`,
    label: `${wheelCount}-Wheeler`,
    desc: "Vehicle category",
    prefix: "S",
    angle: 0
  };
}

export function getSlotStatus(space) {
  if (space?.occupied ?? space?.isOccupied) return "occupied";
  if (space?.reserved) return "reserved";
  return "available";
}

export function formatTimeInput(value) {
  return value ? String(value).slice(0, 5) : "";
}

export function formatDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString([], {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

export function formatDuration(entryIso, exitIso) {
  if (!entryIso) return "—";
  const start = new Date(entryIso).getTime();
  const end = exitIso ? new Date(exitIso).getTime() : Date.now();
  const diffMin = Math.max(0, Math.round((end - start) / 60000));
  if (diffMin < 1) return "< 1m";
  if (diffMin < 60) return `${diffMin}m`;
  const hrs = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  return mins ? `${hrs}h ${mins}m` : `${hrs}h`;
}

export function initials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(p => p[0]?.toUpperCase() || "")
    .join("") || "WS";
}

export function pct(part, total) {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}
