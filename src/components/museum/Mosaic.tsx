import React, { useEffect, useState } from "react";
import {
  Animated,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import {
  opening,
  quarterTurn,
  restored,
  type Tiles,
} from "../../lib/museum/mosaic";
import { useReducedMotion } from "../../hooks/useExplorerSensors";
import { colors, theme } from "../../theme";
import { Button, s } from "../ui";
import { DiscoverySound } from "./DiscoverySound";
import { atlas } from "./Artwork";

function Tile({
  size,
  index,
  turns,
  reduced,
}: {
  size: number;
  index: number;
  turns: number;
  reduced: boolean;
}) {
  const [rotation] = useState(() => new Animated.Value(turns));
  useEffect(() => {
    const animation = Animated.timing(rotation, {
      toValue: turns,
      duration: reduced ? 0 : theme.motion.fast,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [rotation, reduced, turns]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        width: size,
        height: size,
        overflow: "hidden",
        transform: [
          {
            rotate: rotation.interpolate({
              inputRange: [0, 4],
              outputRange: ["0deg", "360deg"],
              extrapolate: "extend",
            }),
          },
        ],
      }}
    >
      <Image
        source={atlas}
        accessible={false}
        resizeMode="stretch"
        style={{
          width: size * 6,
          height: size * 2,
          position: "absolute",
          left: -(index % 2) * size,
          top: -Math.floor(index / 2) * size,
        }}
      />
    </Animated.View>
  );
}
export function Mosaic({ volume = 0 }: { volume?: number }) {
  const { width } = useWindowDimensions();
  const half = Math.floor(Math.min(312, width - 92) / 2);
  const [tiles, setTiles] = useState<Tiles>(opening);
  const reduced = useReducedMotion();
  const done = restored(tiles);
  return (
    <View style={{ gap: 12 }}>
      <Text style={{ ...theme.type.label, color: "#F4D398" }}>
        L’ATELIER DE CATIA
      </Text>
      <Text accessibilityRole="header" style={s.heading}>
        {done ? "Le dauphin est reconstitué !" : "Restaure la mosaïque"}
      </Text>
      <Text style={s.body}>
        {done
          ? "Le motif est de nouveau entier. Cette création du jeu s’inspire des dauphins de la mosaïque des Jeux du cirque."
          : "Touche un fragment pour le tourner d’un quart de tour. Raccorde les bordures rouges et la silhouette du dauphin."}
      </Text>
      <View
        style={{
          alignSelf: "center",
          flexDirection: "row",
          flexWrap: "wrap",
          width: half * 2,
          backgroundColor: colors.bg,
          overflow: "hidden",
          borderRadius: 18,
        }}
      >
        {tiles.map((turns, index) => (
          <Pressable
            key={index}
            accessible
            accessibilityRole="button"
            accessibilityLabel={
              "Fragment " +
              (index + 1) +
              ", " +
              (turns % 4 === 0
                ? "à l’endroit"
                : "rotation " + 90 * (turns % 4) + " degrés")
            }
            accessibilityHint="Tourner de 90 degrés dans le sens des aiguilles d’une montre"
            accessibilityState={{ disabled: done }}
            disabled={done}
            onPress={() => setTiles((current) => quarterTurn(current, index))}
            style={{ width: half, height: half, overflow: "hidden" }}
          >
            <Tile size={half} index={index} turns={turns} reduced={reduced} />
            {!done && (
              <View
                pointerEvents="none"
                style={[
                  StyleSheet.absoluteFill,
                  { borderWidth: 1, borderColor: colors.line },
                ]}
              />
            )}
          </Pressable>
        ))}
      </View>
      <Text
        accessibilityLiveRegion="polite"
        style={[s.caption, { color: colors.turquoise, textAlign: "center" }]}
      >
        {done
          ? "Exposition restaurée"
          : tiles.filter((t) => t % 4 === 0).length + " / 4 fragments orientés"}
      </Text>
      {done && <DiscoverySound volume={volume} />}
      <Button
        secondary
        title={done ? "Restaurer à nouveau" : "Recommencer la mosaïque"}
        onPress={() => setTiles(opening)}
      />
    </View>
  );
}
