import React, { useEffect, useState } from "react";
import { Animated, Image, StyleSheet, View } from "react-native";
import { useReducedMotion } from "../../hooks/useExplorerSensors";
import { theme } from "../../theme";
import type { Chapter } from "../../data/adventures/lugdunum";

export const atlas = require("../../../assets/museum/lugdunum.jpg");

/** A single bundled atlas. No network request or per-frame JS cropping. */
export function Artwork({
  chapter,
  size = 156,
  reveal = false,
  veiled = false,
}: {
  chapter: Chapter;
  size?: number;
  reveal?: boolean;
  veiled?: boolean;
}) {
  const reduced = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(reveal ? 0 : 1));
  useEffect(() => {
    if (!reveal || reduced) {
      progress.setValue(1);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: theme.motion.reward,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [progress, reduced, reveal]);
  return (
    <Animated.View
      style={{
        width: size,
        height: size,
        alignSelf: "center",
        opacity: progress,
        transform: [
          {
            scale: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [0.85, 1],
            }),
          },
        ],
      }}
    >
      <View style={[styles.window, { borderRadius: size / 2 }]}>
        <Image
          source={atlas}
          accessibilityLabel={veiled ? "Objet à découvrir" : chapter.name}
          accessibilityIgnoresInvertColors
          resizeMode="stretch"
          style={{
            width: size * 3,
            height: size,
            left: -chapter.panel * size,
            opacity: veiled ? 0.18 : 1,
          }}
        />
      </View>
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            borderRadius: size / 2,
            borderWidth: 1,
            borderColor: veiled ? "#465D78" : "#F9D89A88",
          },
        ]}
      />
    </Animated.View>
  );
}

export function Triptych() {
  return (
    <Image
      source={atlas}
      resizeMode="stretch"
      style={{ width: "100%", aspectRatio: 3, borderRadius: 16 }}
      accessibilityLabel="Trois illustrations de jeu. Un dauphin en mosaïque, le grand théâtre et une rosace de marbre."
    />
  );
}
const styles = StyleSheet.create({
  window: { overflow: "hidden", flex: 1, backgroundColor: "#061229" },
});

export function FourviereCover() {
  return (
    <Image
      source={require("../../../assets/museum/fourviere.jpg")}
      accessibilityLabel="Illustration artistique de Fourvière. Catia contemple les gradins du théâtre au crépuscule."
      style={{ width: "100%", aspectRatio: 2, borderRadius: 18 }}
      resizeMode="cover"
    />
  );
}
