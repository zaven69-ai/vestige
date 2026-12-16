import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import type { Fix } from "../../../lib/game";
import { catiaMapSpec, type CatiaPhase } from "../../../lib/avatars/catiaMap";
import {
  catiaFrameMs,
  trackCatia,
  type CatiaTrack,
} from "../../../lib/avatars/catiaMotion";

export function useCatiaMovement(fix: Fix, active: boolean, simulated = false) {
  const history = useRef<CatiaTrack | null>(null);
  const [phase, setPhase] = useState<CatiaPhase>("idle");
  useEffect(() => {
    if (!active || simulated) {
      history.current = null;
      return;
    }
    const now = Date.now();
    const motion = trackCatia(history.current, fix, now);
    history.current = motion;
    const update = setTimeout(
      () => setPhase(motion.until > Date.now() ? motion.phase : "idle"),
      0,
    );
    if (motion.until <= now) return () => clearTimeout(update);
    const timer = setTimeout(() => setPhase("idle"), motion.until - now);
    return () => {
      clearTimeout(update);
      clearTimeout(timer);
    };
  }, [fix, active, simulated]);
  if (!active) return "idle";
  if (!simulated) return phase;
  const speed = fix.speed ?? 0;
  return speed >= 2.2 ? "run" : speed >= 0.6 ? "walk" : "idle";
}

export function useCatiaForeground() {
  const [foreground, setForeground] = useState(
    AppState.currentState === "active",
  );
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) =>
      setForeground(state === "active"),
    );
    return () => sub.remove();
  }, []);
  return foreground;
}

/** Changing tempo or facing keeps the stride. A new clip starts on frame 0. */
export function useCatiaFrame(
  phase: CatiaPhase,
  active: boolean,
  speed?: number | null,
) {
  const [snapshot, setSnapshot] = useState({ phase, frame: 0 });
  const interval = catiaFrameMs(phase, speed);
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(
      () =>
        setSnapshot((last) => ({
          phase,
          frame:
            last.phase === phase
              ? (last.frame + 1) % catiaMapSpec.frames[phase]
              : 1,
        })),
      interval,
    );
    return () => clearInterval(timer);
  }, [phase, active, interval]);
  return active && snapshot.phase === phase ? snapshot.frame : 0;
}

/** One brief glint after returning from a discovery sheet. Never on hydration. */
export function useCatiaGlint(count: number | undefined, active: boolean) {
  const baseline = useRef(count);
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (
      count === undefined ||
      baseline.current === undefined ||
      count <= baseline.current
    ) {
      baseline.current = count;
      return;
    }
    if (!active) return;
    baseline.current = count;
    let tick = 0;
    const timer = setInterval(() => {
      tick += 1;
      setStep(tick < 11 ? tick : 0);
      if (tick >= 11) clearInterval(timer);
    }, 100);
    return () => {
      clearInterval(timer);
      setStep(0);
    };
  }, [active, count]);
  return active && count !== undefined ? step : 0;
}
