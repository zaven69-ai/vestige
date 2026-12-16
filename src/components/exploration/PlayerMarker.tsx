import React, { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Platform, Easing } from "react-native";
import { Marker, type MapMarker } from "react-native-maps";
import type { Fix } from "../../lib/game";
import { avatarMotion } from "../../lib/exploration";
import { avatarFacing, avatarSpec } from "../../lib/avatar";
import { CatiaSprite } from "./CatiaSprite";
import { useCatiaMovement } from "./avatar/useCatiaFrame";
import { catiaMapSpec, type MapPlayerChoice } from "../../lib/avatars/catiaMap";
import { theme } from "../../theme";
import { useAvatarPreferences } from "../../lib/avatars/preferences";
import { useAvatarFrame } from "./avatar/useAvatarFrame";
import { useAvatarAssets } from "./avatar/useAvatarAssets";
const AnimatedMarker = Animated.createAnimatedComponent(Marker);
export function PlayerMarker({
  fix,
  direction,
  reducedMotion,
  mapHeading,
  active,
  character = "catia",
  animate = true,
  simulated = false,
  visible = true,
  discoveryCount,
}: {
  fix: Fix;
  direction: number | null;
  reducedMotion: boolean;
  mapHeading: number;
  active: boolean;
  character?: MapPlayerChoice;
  animate?: boolean;
  simulated?: boolean;
  visible?: boolean;
  discoveryCount?: number;
}) {
  const showing = active && visible;
  const catiaPhase = useCatiaMovement(
    fix,
    showing && animate && !reducedMotion && character === "catia",
    simulated,
  );
  const { pack, activeChoice, packVersion } = useAvatarPreferences();
  const [initialPoint] = useState(() => ({
    latitude: fix.latitude,
    longitude: fix.longitude,
  }));
  const [coordinate] = useState(() => ({
    latitude: new Animated.Value(fix.latitude),
    longitude: new Animated.Value(fix.longitude),
  }));
  const marker = useRef<MapMarker | null>(null),
    previous = useRef(fix);
  const redraw = useCallback(() => marker.current?.redraw(), []);
  const facing = avatarFacing(direction, mapHeading);
  const ready = useAvatarAssets(
    facing,
    showing && !reducedMotion && character !== "catia",
    pack.sprites,
    `${activeChoice}:${packVersion}`,
  );
  const frame = useAvatarFrame(
    fix,
    showing && character !== "catia",
    reducedMotion,
    ready,
  );
  const pose =
    showing && !reducedMotion && ready
      ? frame
      : { phase: "idle" as const, frame: 0 };
  const image = pack.sprites[facing][pose.phase][pose.frame];
  const travel = useRef<Animated.CompositeAnimation | null>(null);
  useEffect(() => () => travel.current?.stop(), []);
  useEffect(() => {
    const motion = simulated
      ? fix.timestamp <= previous.current.timestamp
        ? "hold"
        : reducedMotion ||
            Math.abs(fix.latitude - previous.current.latitude) > 0.001 ||
            Math.abs(fix.longitude - previous.current.longitude) > 0.001
          ? "snap"
          : "animate"
      : avatarMotion(previous.current, fix, reducedMotion);
    // A sub-threshold fix should not interrupt an interpolation in progress.
    if (motion === "hold" && ((showing && !reducedMotion) || !travel.current))
      return;
    if (motion !== "hold") previous.current = fix;
    travel.current?.stop();
    travel.current = null;
    const point = {
      latitude: previous.current.latitude,
      longitude: previous.current.longitude,
    };
    const duration =
      motion !== "animate" || !showing
        ? 0
        : simulated
          ? 250
          : theme.motion.travel;
    if (Platform.OS === "android")
      marker.current?.animateMarkerToCoordinate(point, duration);
    else if (!duration) {
      coordinate.latitude.setValue(point.latitude);
      coordinate.longitude.setValue(point.longitude);
    } else {
      const config = {
        duration,
        easing: Easing.linear,
        useNativeDriver: false,
      };
      const animation = Animated.parallel([
        Animated.timing(coordinate.latitude, {
          ...config,
          toValue: point.latitude,
        }),
        Animated.timing(coordinate.longitude, {
          ...config,
          toValue: point.longitude,
        }),
      ]);
      travel.current = animation;
      animation.start(() => {
        if (travel.current === animation) travel.current = null;
      });
    }
  }, [coordinate, fix, reducedMotion, showing, simulated]);
  const isCatia = character === "catia";
  const spec = isCatia ? catiaMapSpec : avatarSpec;
  // Catia is a single animated PNG view; no GL context is mounted on the map.
  // The previous avatar keeps its existing native-image path.
  const props = {
    ref: marker,
    image: isCatia ? undefined : image,
    anchor: spec.anchor,
    centerOffset: {
      x: 0,
      y: -(spec.height * (spec.anchor.y - 0.5)),
    },
    zIndex: 100,
    rotation: 0,
    flat: false,
    // The sprite requests a redraw after each PNG load or glint step.
    tracksViewChanges: false,
    tappable: false,
    identifier: "vestige-player",
    accessibilityLabel: simulated
      ? "Catia, position simulée de démonstration, aucun XP"
      : isCatia
        ? "Catia, position GPS réelle du joueur"
        : "Votre explorateur VESTIGE, position GPS réelle",
  };
  const sprite = isCatia ? (
    <CatiaSprite
      facing={facing}
      relativeHeading={direction === null ? undefined : direction - mapHeading}
      phase={catiaPhase}
      speed={fix.speed}
      discoveryCount={
        simulated || !animate || !visible ? undefined : discoveryCount
      }
      active={showing && animate}
      reducedMotion={reducedMotion}
      onLoad={redraw}
    />
  ) : null;
  return Platform.OS === "android" ? (
    <Marker {...props} coordinate={initialPoint}>
      {sprite}
    </Marker>
  ) : (
    <AnimatedMarker {...props} coordinate={coordinate}>
      {sprite}
    </AnimatedMarker>
  );
}
