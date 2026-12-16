import test from "node:test";
import assert from "node:assert/strict";
import {
  createDownloads,
  onlineTourId,
  playableItems,
  offlineItem,
} from "../src/lib/community/offline.ts";
import {
  communityTours,
  shareCode,
  importCode,
} from "../src/lib/community/model.ts";
import { startVisit, advanceVisit } from "../src/lib/live/session.ts";
import {
  checkpoint,
  emptyCheckpoints,
  restoreTourState,
} from "../src/lib/live/checkpoints.ts";

const A = "aec369c0-38be-4b6a-9b25-5070b87bd1ee";
const B = "a26042ab-c094-476b-8097-9023a14c3a45";
const id = "11b5773c-3abb-42da-9b35-9b304895120b";
const poiIds = ["saint-jean", "fourviere"];
const names = new Map([
  ["saint-jean", "Saint-Jean"],
  ["fourviere", "Fourvière"],
]);
const points = poiIds.map((poi) => ({
  id: poi,
  latitude: 45,
  longitude: 4,
  source: "https://example.org",
}));
const route = {
  ...offlineItem({ id, poiIds }, names),
  author: {
    alias: "Pseudo",
    bio: "donnée personnelle",
    city: "Ville déclarée",
    avatar: "book" as const,
  },
  title: "Parcours test",
  text: "Récit de test.",
  owned: true,
};

function fixture() {
  const values = new Map<string, string>();
  const storage = {
    getItem: async (k: string) => values.get(k) ?? null,
    setItem: async (k: string, v: string) => {
      values.set(k, v);
    },
  };
  return { values, storage, downloads: createDownloads(storage, names) };
}

test("offline favorites store only ordered public IDs and survive a restart under the same account", async () => {
  const { values, storage, downloads } = fixture();
  await downloads.save(A, {
    ...route,
    photos: ["file:///private.jpg"],
    gps: { latitude: 43 },
  } as typeof route);
  const reopened = createDownloads(storage, names);
  assert.deepEqual(await reopened.read(B), []);
  assert.equal(values.size, 1);
  assert.deepEqual(JSON.parse([...values.values()][0]), [{ id, poiIds }]);
  const copies = await reopened.read(A);
  assert.equal(copies[0].title, "Saint-Jean → Fourvière");
  assert.equal(copies[0].owned, false);
  assert.equal(copies[0].text, "");
  const [tour] = communityTours(playableItems([], [], A, [], copies), points);
  assert.equal(tour.id, onlineTourId(A, id));
  assert.equal(tour.presenceRequired, true);
  assert.equal(tour.community?.status, "community_published_unverified");
  assert.deepEqual(
    tour.stops.map((stop) => stop.poiId),
    poiIds,
  );
  assert.ok(tour.stops.every((stop) => !stop.storyId && !stop.history));
  assert.deepEqual(playableItems([], [], undefined, [route], copies), []);
});

test("ineligible or malformed downloads are rejected before writes", async () => {
  const { values, downloads } = fixture();
  for (const item of [
    { ...route, visibility: "draft" as const },
    { ...route, kind: "discovery" as const },
    { ...route, id: "social-copy" },
    { ...route, id: "lugdunum" },
    { ...route, poiIds: ["saint-jean", "saint-jean"] },
    { ...route, poiIds: ["saint-jean", "missing"] },
    { ...route, poiIds: ["saint-jean"] },
  ])
    await assert.rejects(downloads.save(A, item));
  await assert.rejects(downloads.save("", route));
  assert.equal(values.size, 0);
});

test("successful fresh catalogue overrides cached content and removes deleted or reordered routes", async () => {
  const { downloads } = fixture();
  const copies = await downloads.save(A, route);
  const items = playableItems([], [], A, [route], copies);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, route.title);
  assert.equal((await downloads.reconcile(A, [route])).length, 1);
  assert.deepEqual(
    await downloads.reconcile(A, [{ ...route, poiIds: [...poiIds].reverse() }]),
    [],
  );
  await downloads.save(A, route);
  assert.deepEqual(await downloads.reconcile(A, []), []);
  assert.deepEqual(await downloads.read(A), []);
});

test("download writes serialize, are idempotent and allow account-specific recovery", async () => {
  const { values, downloads } = fixture();
  await Promise.all([
    downloads.save(A, route),
    downloads.save(A, route),
    downloads.save(B, route),
  ]);
  assert.equal((await downloads.read(A)).length, 1);
  const key = [...values.keys()].find((key) => key.endsWith(A))!;
  values.set(key, "damaged");
  await assert.rejects(downloads.remove(A, id));
  assert.equal(values.get(key), "damaged");
  assert.deepEqual(await downloads.clear(A), []);
  assert.equal((await downloads.read(B)).length, 1);
  assert.deepEqual(await downloads.remove(B, id), []);
});

test("a local report hides the route from the guidance engine and preserves old progress", () => {
  const local = { ...route, id: "social-import-a" };
  const [tour] = communityTours([local], points);
  const session = startVisit(tour, 1);
  const hidden = communityTours(
    playableItems([local], [local.id], A, [], []),
    points,
  );
  assert.equal(hidden.length, 0);
  const restored = restoreTourState(null, JSON.stringify(session), hidden);
  assert.equal(restored.session, null);
  assert.equal(restored.store.activeTourId, null);
  assert.deepEqual(restored.store.sessions[tour.id], session);
});

test("online progress is isolated per account, resumes for its owner and survives disconnection", () => {
  const [a, b] = [A, B].map(
    (account) =>
      communityTours(playableItems([], [], account, [route], []), points)[0],
  );
  assert.notEqual(a.id, b.id);
  const session = advanceVisit(startVisit(a, 1), a, "consulted", 2);
  const raw = JSON.stringify(checkpoint(emptyCheckpoints(), session));
  assert.deepEqual(restoreTourState(raw, null, [a]).session, session);
  const other = restoreTourState(raw, null, [b]);
  assert.equal(other.session, null);
  assert.equal(other.store.sessions[b.id], undefined);
  assert.deepEqual(other.store.sessions[a.id], session);
  const newStore = checkpoint(other.store, startVisit(b, 3));
  assert.deepEqual(
    restoreTourState(JSON.stringify(newStore), JSON.stringify(session), [b])
      .session,
    newStore.sessions[b.id],
  );
  assert.equal(
    restoreTourState(raw, JSON.stringify(session), []).session,
    null,
  );
  for (const bad of [
    { ...session, index: 99 },
    { ...session, index: -2 },
    { ...session, outcomes: { test: "invalid" } },
  ])
    assert.throws(() => restoreTourState(null, JSON.stringify(bad), []));
});

test("legacy unowned UUIDs are retained without assigning them to a new account", () => {
  const [legacy] = communityTours([route], points);
  const session = startVisit(legacy, 8);
  const tours = communityTours(playableItems([], [], A, [route], []), points);
  const restored = restoreTourState(null, JSON.stringify(session), tours);
  assert.equal(restored.session, null);
  assert.deepEqual(restored.store.sessions[id], session);
  assert.equal(restored.store.sessions[tours[0].id], undefined);
});

test("a public copy excludes bio and city by default and cannot forward someone else's profile", () => {
  const decode = (withBio: boolean, owned = true) =>
    importCode(
      shareCode({ ...route, owned }, withBio),
      new Set(poiIds),
      "social-import-preview",
      1,
    ).author;
  assert.deepEqual(decode(false), { ...route.author, bio: "", city: "" });
  assert.deepEqual(decode(true), route.author);
  assert.deepEqual(decode(true, false), decode(false));
});
