import { test } from "node:test";
import assert from "node:assert/strict";
import { calendarBounds, challenges } from "../src/lib/challenges.ts";

const catalogue = [
  { id: "a", city: "Lyon", era: "Antiquité" },
  { id: "b", city: "Vienne", era: "Moyen Âge" },
  { id: "c", city: "Lyon", era: "Époque à vérifier" },
  { id: "d", city: "Sainte-Colombe", era: "Période non précisée" },
];
const now = new Date(2026, 11, 16, 10).getTime();

test("weekly and daily discoveries count distinct catalogue IDs in their local windows", () => {
  const { monday, today } = calendarBounds(now);
  const journal = Object.freeze({
    a: monday - 1,
    b: monday,
    c: today,
    d: today - 1,
    unknown: now,
  });
  const result = challenges(journal, [...catalogue, catalogue[2]], now);
  assert.deepEqual(result.day, { value: 1, goal: 1 });
  assert.deepEqual(result.week, { value: 3, goal: 2 });
  assert.equal(result.complete, true);
  assert.ok(result.cities.every((c) => c.next === undefined));
  assert.deepEqual(
    result.cities.map(({ city, count }) => [city, count]),
    [
      ["Lyon", 2],
      ["Vienne", 1],
      ["Sainte-Colombe", 1],
    ],
  );
  assert.deepEqual(result.periods, [
    { name: "Antiquité", count: 1 },
    { name: "Moyen Âge", count: 1 },
  ]);
});

test("Monday at local midnight resets only the two challenges, including across years", () => {
  const sunday = new Date(2027, 0, 3, 23, 59, 59, 999).getTime();
  const monday = sunday + 1;
  assert.equal(calendarBounds(sunday).monday, new Date(2026, 11, 28).getTime());
  assert.equal(calendarBounds(monday).monday, monday);
  const journal = { a: sunday };
  const last = challenges(journal, catalogue, sunday);
  const next = challenges(journal, catalogue, monday);
  assert.equal(last.day.value, 1);
  assert.equal(last.week.value, 1);
  assert.equal(next.day.value, 0);
  assert.equal(next.week.value, 0);
  assert.deepEqual(last.cities, next.cities);
  assert.deepEqual(last.periods, next.periods);
});

test("calendar boundaries use the next local midnight across clock changes", () => {
  for (const [month, day] of [
    [2, 29],
    [9, 25],
  ]) {
    const time = new Date(2026, month, day, 12).getTime();
    const bounds = calendarBounds(time);
    assert.equal(bounds.today, new Date(2026, month, day).getTime());
    assert.equal(bounds.tomorrow, new Date(2026, month, day + 1).getTime());
    assert.equal(bounds.monday, new Date(2026, month, day - 6).getTime());
  }
});

test("invalid, inherited, future and unknown entries grant no grades or discoveries", () => {
  const journal = Object.assign(Object.create({ d: now }), {
    a: now + 1,
    b: NaN,
    c: -1,
    unknown: now,
  });
  const result = challenges(journal, catalogue, now);
  assert.equal(result.day.value, 0);
  assert.equal(result.week.value, 0);
  assert.equal(result.complete, false);
  assert.equal(result.cities.length, 2);
  assert.ok(
    result.cities.every(
      (c) => c.count === 0 && !c.rank && c.next?.threshold === 1,
    ),
  );
  assert.deepEqual(result.periods, []);
});

test("no impossible prompts once the catalogue is exhausted", () => {
  const previous = calendarBounds(now).monday - 1;
  const journal = { a: previous, b: previous, c: previous };
  const before = challenges(journal, catalogue, now);
  assert.equal(before.week.goal, 1);
  assert.equal(before.complete, false);
  const last = challenges({ ...journal, d: now }, catalogue, now);
  assert.deepEqual(last.week, { value: 1, goal: 1 });
  assert.equal(last.complete, true);
  const after = challenges({ ...journal, d: previous }, catalogue, now);
  assert.equal(after.week.goal, 0);
  assert.equal(after.day.goal, 0);
  assert.equal(after.complete, true);
});

test("local ranks have independent thresholds and a final grade without a completion target", () => {
  const places = Array.from({ length: 21 }, (_, i) => ({
    ...catalogue[0],
    id: String(i),
  }));
  for (const [count, grade, next] of [
    [1, "Éclaireur", 4],
    [4, "Arpenteur", 10],
    [10, "Cartographe", 20],
    [20, "Gardien de la mémoire", undefined],
    [21, "Gardien de la mémoire", undefined],
  ] as const) {
    const journal = Object.fromEntries(
      places.slice(0, count).map(({ id }) => [id, now]),
    );
    const [lyon, vienne] = challenges(journal, places, now).cities;
    assert.equal(lyon.rank, grade);
    assert.equal(lyon.next?.threshold, next);
    assert.equal(vienne.rank, undefined);
  }
});
