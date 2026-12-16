import type { AvatarFacing } from "../avatar.ts";
import { isFreshFix } from "../exploration.ts";
import { distance, type Fix } from "../game.ts";
import { catiaMapSpec, catiaMovement, type CatiaPhase } from "./catiaMap.ts";

export type CatiaTrack = {
  anchor: Fix | null;
  timestamp: number;
  phase: CatiaPhase;
  until: number;
};

/** Visual state only. The map and the discovery rules still use the raw fix. */
export function trackCatia(
  previous: CatiaTrack | null,
  fix: Fix,
  now: number,
): CatiaTrack {
  const { timestamp, accuracy, speed } = fix;
  const resting: CatiaTrack = {
    anchor: fix,
    timestamp,
    phase: "idle",
    until: 0,
  };
  if (previous && timestamp <= previous.timestamp) return previous;
  if (
    !isFreshFix(fix, now) ||
    fix.mocked ||
    accuracy === null ||
    !Number.isFinite(accuracy) ||
    accuracy < 0 ||
    accuracy > 35
  )
    return { ...resting, anchor: null, timestamp: now };

  const anchor = previous?.anchor;
  if (!anchor || timestamp - anchor.timestamp > 10_000) return resting;
  const seconds = (timestamp - anchor.timestamp) / 1000;
  // Reject a teleport even if the device reports a plausible walking speed.
  const drift = Math.min(12, Math.max(4, accuracy, anchor.accuracy ?? 0));
  if (
    distance(anchor, fix) > seconds * 5 + drift ||
    (speed != null &&
      (!Number.isFinite(speed) || (speed >= 0 && speed < 0.6) || speed > 5))
  )
    return resting;

  const motion = catiaMovement(anchor, fix, now);
  if (motion.phase === "idle") {
    // At 1 Hz each individual stride may be below the 3–8 m visual threshold.
    // Accumulate displacement from the last confirmed step, never extending
    // a previous walking deadline just because new fixes keep arriving.
    return previous.until > now
      ? { ...previous, timestamp }
      : { ...resting, anchor };
  }
  const keepRunning =
    previous.phase === "run" && previous.until > now && (speed ?? 0) >= 1.9;
  return {
    ...resting,
    phase: keepRunning ? "run" : motion.phase,
    until: motion.until,
  };
}

/** Quantized tempo keeps short GPS fluctuations from restarting the clock. */
export function catiaFrameMs(phase: CatiaPhase, speed?: number | null) {
  if (speed != null && Number.isFinite(speed) && speed >= 0.6) {
    if (phase === "walk" && speed < 1.05) return 145;
    if (phase === "walk" && speed < 1.35) return 120;
    if (phase === "run" && speed < 2.6) return 110;
  }
  return catiaMapSpec.frameMs[phase];
}

const bearings = {
  n: 0,
  ne: 45,
  e: 90,
  se: 135,
  s: 180,
  sw: 225,
  w: 270,
  nw: 315,
};

/** Five degrees of hysteresis around each 45° sector, including due north. */
export function stableCatiaFacing(
  previous: AvatarFacing,
  next: AvatarFacing,
  relativeHeading?: number,
): AvatarFacing {
  if (previous === "unknown" || next === "unknown" || relativeHeading == null)
    return next;
  const offset =
    ((((relativeHeading - bearings[previous]) % 360) + 540) % 360) - 180;
  return Math.abs(offset) <= 27.5 ? previous : next;
}

/** Project the facing onto the elliptical compass around the feet. */
export function catiaNeedle(facing: AvatarFacing) {
  if (facing === "unknown") return null;
  const angle = (bearings[facing] * Math.PI) / 180;
  return {
    left: Math.round(44 + 33 * Math.sin(angle)),
    top: Math.round(118 - 10 * Math.cos(angle)),
  };
}
