import React, { useEffect, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { Asset } from "expo-asset";
import { catiaMapSpec, type CatiaPhase } from "../../lib/avatars/catiaMap";
import { catiaNeedle, stableCatiaFacing } from "../../lib/avatars/catiaMotion";
import type { AvatarFacing } from "../../lib/avatar";
import { colors } from "../../theme";
import { catiaSprites } from "./avatar/catiaSprites";
import {
  useCatiaForeground,
  useCatiaFrame,
  useCatiaGlint,
} from "./avatar/useCatiaFrame";

const loaded = new Map<string, Promise<unknown>>();
const glints = [
  { left: 13, top: 62, size: 7 },
  { left: 75, top: 83, size: 5 },
  { left: 65, top: 38, size: 8 },
];
export function CatiaSprite({
  facing,
  relativeHeading,
  phase,
  speed,
  discoveryCount,
  active,
  reducedMotion,
  onLoad,
}: {
  facing: AvatarFacing;
  relativeHeading?: number;
  phase: CatiaPhase;
  speed?: number | null;
  discoveryCount?: number;
  active: boolean;
  reducedMotion: boolean;
  onLoad?: () => void;
}) {
  const [ready, setReady] = useState<string | null>(null);
  const [previous, setPrevious] = useState(facing);
  const orientation = stableCatiaFacing(previous, facing, relativeHeading);
  if (previous !== orientation) setPrevious(orientation);
  const angle = orientation === "unknown" ? "s" : orientation;
  const needle = catiaNeedle(orientation);
  const key = `${angle}:${phase}`;
  const foreground = useCatiaForeground();
  const animate = active && foreground && !reducedMotion;
  useEffect(() => {
    if (!animate) return;
    let alive = true;
    let promise = loaded.get(key);
    if (!promise) {
      promise = Asset.loadAsync(catiaSprites[angle][phase]).catch((e) => {
        loaded.delete(key);
        throw e;
      });
      loaded.set(key, promise);
    }
    void promise
      .then(() => {
        if (alive) setReady(key);
      })
      .catch((e) => console.warn("[Catia sprites]", e));
    return () => {
      alive = false;
    };
  }, [angle, key, phase, animate]);

  const frame = useCatiaFrame(phase, animate && ready === key, speed);
  const glint = useCatiaGlint(
    foreground && !reducedMotion ? discoveryCount : undefined,
    animate,
  );
  useEffect(() => {
    // Android snapshots custom markers. Update the overlay even on an idle frame.
    onLoad?.();
  }, [glint, onLoad, orientation]);

  return (
    <View pointerEvents="none" collapsable={false} style={styles.body}>
      <View style={[styles.ring, glint > 0 && styles.lit]} />
      <View style={styles.shadow} />
      <Image
        source={catiaSprites[angle][phase][frame]}
        resizeMode="contain"
        fadeDuration={0}
        onLoad={onLoad}
        onError={(e) => console.warn("[Catia PNG]", e.nativeEvent.error)}
        style={styles.body}
      />
      {needle && <View style={[styles.needle, needle]} />}
      {glint > 0 &&
        glints.map(({ top, left, size }) => (
          <View
            key={left}
            style={[
              styles.spark,
              {
                top: top - glint * 2,
                left,
                opacity: Math.sin((Math.PI * glint) / 11),
                width: size,
                height: size,
              },
            ]}
          />
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { width: catiaMapSpec.width, height: catiaMapSpec.height },
  ring: {
    position: "absolute",
    width: 66,
    height: 66,
    left: 15,
    top: 89,
    transform: [{ scaleY: 20 / 66 }],
    borderRadius: 33,
    borderWidth: 2,
    borderColor: colors.turquoise,
    backgroundColor: "#0D535C80",
  },
  lit: { borderColor: "#FFE6A6", backgroundColor: "#D8BE8066" },
  shadow: {
    position: "absolute",
    width: 39,
    height: 39,
    borderRadius: 20,
    transform: [{ scaleY: 9 / 39 }],
    backgroundColor: "#020D2788",
    top: 103,
    left: 29,
  },
  needle: {
    position: "absolute",
    width: 8,
    height: 8,
    backgroundColor: "#98FFF3",
    borderColor: colors.bg,
    borderWidth: 1,
    transform: [{ rotate: "45deg" }],
  },
  spark: {
    position: "absolute",
    backgroundColor: "#FFE6A6",
    borderColor: "#FFFFFF",
    borderWidth: 1,
    transform: [{ rotate: "45deg" }],
  },
});
