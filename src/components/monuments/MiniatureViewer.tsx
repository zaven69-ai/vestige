import React, { memo, useMemo, useRef, useState } from "react";
import {
  Image,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import type { MonumentMiniature } from "../../lib/miniatures/assets";
import {
  isMiniatureDrag,
  miniatureDragSteps,
  turnMiniature,
} from "../../lib/miniatures/rotation";
import { colors, theme } from "../../theme";
import { Icon, s } from "../ui";

type Props = { miniature: MonumentMiniature; name: string };

export const MiniatureViewer = memo(function MiniatureViewer({
  miniature,
  name,
}: Props) {
  const [index, setIndex] = useState(0);
  const [failedPreview, setFailedPreview] = useState(false);
  const [failedView, setFailedView] = useState<number | null>(null);
  const count = miniature.views.length;
  // Both Blender scripts export preview.png from the original render of view 0.
  const source =
    index === 0 && !failedPreview ? miniature.preview : miniature.views[index];
  const offset = useRef(0);
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, { dx, dy, numberActiveTouches }) =>
          count > 1 && isMiniatureDrag(dx, dy, numberActiveTouches),
        onPanResponderGrant: () => {
          offset.current = 0;
        },
        onPanResponderMove: (_, { dx, numberActiveTouches }) => {
          if (numberActiveTouches !== 1) return;
          const next = miniatureDragSteps(dx);
          const delta = next - offset.current;
          if (!delta) return;
          offset.current = next;
          setIndex((current) => turnMiniature(current, delta, count));
        },
      }),
    [count],
  );

  const viewLabel = `Vue ${index + 1} sur ${count}`;
  return (
    <View style={styles.viewer}>
      <Text style={styles.legend}>Illustration 2,5D · état actuel stylisé</Text>
      <View style={styles.stage} {...pan.panHandlers}>
        {source != null && source !== failedView ? (
          <Image
            source={source}
            style={styles.image}
            resizeMode="contain"
            fadeDuration={0}
            accessible
            accessibilityLabel={`${name}, miniature 2,5D. ${viewLabel}`}
            onError={() => {
              if (source === miniature.preview) setFailedPreview(true);
              else setFailedView(source);
            }}
          />
        ) : (
          <Text accessibilityRole="alert" style={s.body}>
            Vue indisponible
          </Text>
        )}
      </View>
      {count > 1 && (
        <>
          <View style={styles.controls}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Vue précédente"
              onPress={() => setIndex((i) => turnMiniature(i, -1, count))}
              style={({ pressed }) => [
                styles.control,
                pressed && styles.pressed,
              ]}
            >
              <Icon name="chevron-back" color={colors.turquoise} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Revenir à la vue d’ensemble"
              accessibilityState={{ disabled: index === 0 }}
              disabled={index === 0}
              onPress={() => setIndex(0)}
              style={({ pressed }) => [
                styles.control,
                styles.reset,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.resetLabel}>Vue d’ensemble</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Vue suivante"
              onPress={() => setIndex((i) => turnMiniature(i, 1, count))}
              style={({ pressed }) => [
                styles.control,
                pressed && styles.pressed,
              ]}
            >
              <Icon name="chevron-forward" color={colors.turquoise} />
            </Pressable>
          </View>
          <Text accessibilityLiveRegion="polite" style={styles.hint}>
            {viewLabel} · Balayez l’image pour tourner.
          </Text>
        </>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  viewer: {
    backgroundColor: colors.bg,
    borderRadius: theme.radius.md,
    padding: theme.space.xs,
    gap: theme.space.xs,
  },
  legend: {
    ...theme.type.caption,
    color: colors.turquoise,
    textAlign: "center",
  },
  stage: { height: 220, justifyContent: "center", alignItems: "center" },
  image: { width: "100%", height: "100%" },
  controls: { flexDirection: "row", gap: theme.space.xs },
  control: {
    backgroundColor: colors.raised,
    borderRadius: theme.radius.sm,
    minHeight: theme.controls.minTouch,
    minWidth: theme.controls.minTouch,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.65 },
  reset: { flex: 1, padding: theme.space.xxs },
  resetLabel: {
    ...theme.type.caption,
    color: colors.ink,
    fontWeight: "700",
    textAlign: "center",
  },
  hint: { ...theme.type.caption, color: colors.muted, textAlign: "center" },
});
