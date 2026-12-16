import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isMiniatureDrag,
  miniatureDragSteps,
  turnMiniature,
} from "../src/lib/miniatures/rotation.ts";

test("the viewer cycles through eight angles in both directions and returns to the overview", () => {
  for (const step of [1, -1]) {
    let view = 0;
    const seen = new Set<number>();
    for (let i = 0; i < 8; i++) {
      seen.add(view);
      view = turnMiniature(view, step, 8);
    }
    assert.equal(view, 0);
    assert.equal(seen.size, 8);
  }
  assert.equal(turnMiniature(0, -17, 8), 7);
  assert.equal(turnMiniature(6, 19, 8), 1);
  assert.equal(turnMiniature(0, -1, 0), 0);
  assert.equal(turnMiniature(0, 1, 1), 0);
});

test("taps, vertical sheet scrolls, diagonal movement and pinch gestures do not take control", () => {
  assert.equal(isMiniatureDrag(8, 1, 1), false);
  assert.equal(isMiniatureDrag(16, 110, 1), false);
  assert.equal(isMiniatureDrag(40, -36, 1), false);
  assert.equal(isMiniatureDrag(80, 2, 2), false);
  assert.equal(isMiniatureDrag(-40, 4, 1), true);
  assert.equal(isMiniatureDrag(40, -4, 1), true);
});

test("a drag crosses discrete frames, ignores jitter and can reverse to the starting angle", () => {
  assert.deepEqual(
    [0, -12, -32, -40, -63, -64, -130, -40, 0, 32, 75].map(miniatureDragSteps),
    [0, 0, 1, 1, 1, 2, 4, 1, 0, -1, -2],
  );
});
