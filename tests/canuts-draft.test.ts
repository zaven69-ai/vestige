import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { playableAdventure, type Adventure } from "../src/lib/adventures.ts";
import type { LiveStory } from "../src/lib/live/types.ts";
const load = (path: string) => JSON.parse(readFileSync(new URL("../" + path, import.meta.url), "utf8"));
const all = load("src/data/adventures/lyon.json") as Adventure[];
const draft = all.find((a) => a.id === "lyon-canuts")!;
const stories = load("src/data/live/canuts-drafts.json") as LiveStory[];

test("Canuts is staged but the original two adventures alone remain playable", () => {
  assert.equal(all.length, 6);
  assert.equal(draft.publication, "draft");
  assert.equal(draft.version, 2);
  assert.equal(playableAdventure(draft), false);
  assert.deepEqual(all.filter(playableAdventure).map((a) => a.id), ["lyon-lugdunum", "lyon-medieval"]);
});
test("four unique steps with sources and valid external approaches", () => {
  assert.deepEqual(draft.steps.map((s) => s.poiId), [
    "osm-node-4885281682", "osm-way-197673569", "osm-node-11796078068", "osm-way-1221535523"
  ]);
  assert.equal(new Set(draft.steps.map((s) => s.poiId)).size, 4);
  for (const step of draft.steps) {
    assert.equal(step.status, "documented");
    assert.match(step.checkedAt, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(step.sources.length >= 2 && step.sources.every((s) => s.startsWith("https://")));
    assert.ok(step.approach.latitude > 45.7 && step.approach.latitude < 45.8);
    assert.ok(step.approach.longitude > 4.8 && step.approach.longitude < 4.9);
    assert.ok(step.access.length > 30);
  }
  assert.match(draft.steps[1].text, /1840/);
  assert.match(draft.steps[1].text, /postérieur/);
});
test("four matching scripts remain draft, hash-checked and absent from Live registry", () => {
  assert.deepEqual(stories.map((s) => s.poiId), draft.steps.map((s) => s.poiId));
  const live = load("src/data/live/stories.json") as LiveStory[];
  for (const story of stories) {
    assert.equal(story.status, "draft");
    assert.equal(story.approval, null);
    assert.equal(story.audioId, null);
    assert.equal(story.contentHash, createHash("sha256").update(story.script).digest("hex"));
    assert.ok(story.sources.every((s) => s.url.startsWith("https://")));
    assert.ok(story.script.split(/\s+/).length >= 60 && story.script.split(/\s+/).length <= 75);
    assert.ok(!live.some((s) => s.id === story.id));
  }
});
