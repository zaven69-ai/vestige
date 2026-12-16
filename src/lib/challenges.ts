import type { DiscoveryRecord } from "./achievements.ts";

// Local calendar boundaries also work on days with 23 or 25 hours.
export function calendarBounds(now: number) {
  const local = new Date(now);
  const y = local.getFullYear();
  const m = local.getMonth();
  const d = local.getDate();
  const daysSinceMonday = (local.getDay() + 6) % 7;
  return {
    monday: new Date(y, m, d - daysSinceMonday).getTime(),
    today: new Date(y, m, d).getTime(),
    tomorrow: new Date(y, m, d + 1).getTime(),
  };
}

const ranks = [
  { threshold: 1, title: "Éclaireur" },
  { threshold: 4, title: "Arpenteur" },
  { threshold: 10, title: "Cartographe" },
  { threshold: 20, title: "Gardien de la mémoire" },
] as const;

const periods = [
  "Antiquité",
  "Moyen Âge",
  "XIXe siècle",
  "Époque contemporaine",
] as const;

// A read-only view over the same journal as the permanent achievements.
// No simulated positions, shared tours, listening events or bonus XP.
export function challenges(
  journal: Readonly<Record<string, number>>,
  catalogue: readonly DiscoveryRecord[],
  now: number,
) {
  const { monday, today } = calendarBounds(now);
  const cities = new Map([
    ["Lyon", 0],
    ["Vienne", 0],
  ]);
  const capacity = new Map<string, number>();
  const eras = new Map<string, number>();
  const seen = new Set<string>();
  let day = 0;
  let week = 0;
  let remaining = 0;
  let found = 0;
  for (const { id, city, era } of catalogue) {
    if (seen.has(id)) continue;
    seen.add(id);
    capacity.set(city, (capacity.get(city) ?? 0) + 1);
    if (!Object.hasOwn(journal, id)) {
      remaining++;
      continue;
    }
    const date = journal[id];
    if (!Number.isFinite(date) || date <= 0 || date > now) continue;
    found++;
    if (date >= today) day++;
    if (date >= monday) week++;
    cities.set(city, (cities.get(city) ?? 0) + 1);
    eras.set(era, (eras.get(era) ?? 0) + 1);
  }
  return {
    // A completed catalogue never prompts the player to collect more.
    day: { value: day, goal: Math.min(1, remaining + day) },
    week: { value: week, goal: Math.min(2, remaining + week) },
    complete: seen.size > 0 && found === seen.size,
    cities: Array.from(cities, ([city, count]) => ({
      city,
      count,
      rank: ranks.filter((rank) => rank.threshold <= count).at(-1)?.title,
      next: ranks.find(
        (rank) =>
          rank.threshold > count && rank.threshold <= (capacity.get(city) ?? 0),
      ),
    })),
    // "Époque à vérifier" and "Période non précisée" never unlock a period.
    periods: periods
      .filter((name) => eras.has(name))
      .map((name) => ({ name, count: eras.get(name)! })),
  };
}
