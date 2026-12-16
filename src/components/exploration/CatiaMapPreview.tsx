import React, { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { CatiaSprite } from "./CatiaSprite";
import { Button, Icon } from "../ui";
import { colors, theme } from "../../theme";
import type { CatiaPhase } from "../../lib/avatars/catiaMap";
import type { AvatarFacing } from "../../lib/avatar";

const angles: AvatarFacing[] = ["s", "sw", "w", "nw", "n", "ne", "e", "se"];
const poses = [
  ["idle", "Repos"],
  ["walk", "Marche"],
  ["run", "Course"],
] as const;

export function CatiaMapPreview({
  active,
  reducedMotion,
}: {
  active: boolean;
  reducedMotion: boolean;
}) {
  const [phase, setPhase] = useState<CatiaPhase>("idle"),
    [angle, setAngle] = useState(0),
    [playing, setPlaying] = useState(true),
    [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const sprite = (
    <CatiaSprite
      facing={angles[angle]}
      phase={phase}
      active={active && playing}
      reducedMotion={reducedMotion}
    />
  );
  if (!open)
    return (
      <View pointerEvents="box-none" style={styles.preview}>
        {sprite}
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Ouvrir les poses et les orientations de Catia"
          onPress={() => setOpen(true)}
          style={styles.trigger}
        >
          <Text style={styles.label}>Catia · aperçu sans position GPS</Text>
          <Icon name="chevron-forward" size={16} color={colors.turquoise} />
        </Pressable>
      </View>
    );
  return (
    <Modal
      animationType={reducedMotion ? "none" : "fade"}
      transparent
      onRequestClose={close}
    >
      <View style={styles.scrim}>
        <Pressable
          accessible={false}
          style={StyleSheet.absoluteFill}
          onPress={close}
        />
        <View accessibilityViewIsModal style={styles.panel}>
          <ScrollView contentContainerStyle={styles.details}>
            <Text style={styles.title}>Catia</Text>
            <Text style={styles.description}>
              Aperçu sans position GPS. Ces mouvements ne débloquent aucun lieu.
            </Text>
            {sprite}
            <View style={styles.row}>
              {poses.map(([id, label]) => (
                <Pressable
                  key={id}
                  accessibilityRole="radio"
                  accessibilityLabel={`Aperçu de Catia · ${label}`}
                  accessibilityState={{ checked: phase === id }}
                  onPress={() => setPhase(id)}
                  style={[styles.control, phase === id && styles.selected]}
                >
                  <Text style={styles.label}>{label}</Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.row}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tourner Catia de 45 degrés"
                onPress={() => setAngle((a) => (a + 1) % angles.length)}
                style={styles.control}
              >
                <Text style={styles.label}>Tourner ↻</Text>
              </Pressable>
              {active && !reducedMotion && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setPlaying((p) => !p)}
                  style={styles.control}
                >
                  <Text style={styles.label}>
                    {playing ? "Pause" : "Animer"}
                  </Text>
                </Pressable>
              )}
            </View>
            {(!active || reducedMotion) && (
              <Text style={styles.description}>Animations désactivées</Text>
            )}
            <Button title="Retour à la carte" onPress={close} secondary />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  preview: {
    position: "absolute",
    top: "32%",
    maxWidth: "86%",
    alignSelf: "center",
    alignItems: "center",
    zIndex: 4,
  },
  trigger: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: theme.radius.lg,
    paddingHorizontal: 13,
    paddingVertical: 8,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.turquoise,
  },
  scrim: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.scrim,
  },
  panel: {
    width: "90%",
    maxWidth: 340,
    maxHeight: "85%",
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.panel,
    overflow: "hidden",
  },
  details: { alignItems: "center", gap: 12, padding: 18 },
  title: { ...theme.type.section, color: colors.ink },
  description: {
    ...theme.type.caption,
    color: colors.muted,
    textAlign: "center",
  },
  label: { color: colors.ink, fontSize: 13, fontWeight: "600", flexShrink: 1 },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 6,
  },
  control: {
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: theme.radius.sm,
    backgroundColor: colors.raised,
  },
  selected: {
    backgroundColor: theme.surfaces.success,
    borderColor: colors.turquoise,
  },
});
