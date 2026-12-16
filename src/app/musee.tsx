import { Mosaic } from "../components/museum/Mosaic";
import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, useIsFocused } from "expo-router";
import { useLive } from "../lib/live/LiveProvider";
import {
  Badge,
  Button,
  Card,
  Page,
  ProgressBar,
  s,
  Icon,
} from "../components/ui";
import { Artwork } from "../components/museum/Artwork";
import { SourceLink } from "../components/museum/ChapterPlay";
import {
  badge,
  chapters,
  collectedCount,
  hasBadge,
  title,
} from "../data/adventures/lugdunum";
import { useGame } from "../lib/store";
import { colors } from "../theme";
export default function Museum() {
  const live = useLive();
  const focused = useIsFocused();
  const { objects, museumError, storageError } = useGame();
  const [choice, select] = useState(
    () => chapters.find((c) => objects.includes(c.id)) ?? chapters[0],
  );
  const count = collectedCount(objects);
  const unlocked = objects.includes(choice.id);
  return (
    <Page eyebrow="Salle 01   /   Lyon · Antiquité" title={title}>
      {museumError || storageError ? (
        <Text style={s.body} accessibilityRole="alert">
          La collection ne peut pas être ouverte. Relance l’application pour
          réessayer.
        </Text>
      ) : (
        <>
          <View style={{ gap: 10 }}>
            <Text style={s.rowTitle}>
              {count} / {chapters.length} objets exposés
            </Text>
            <ProgressBar
              value={count}
              max={chapters.length}
              label="Collection de Fourvière"
              tone="turquoise"
            />
          </View>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {chapters.map((c) => {
              const earned = objects.includes(c.id);
              return (
                <Pressable
                  key={c.id}
                  onPress={() => select(c)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: choice === c }}
                  accessibilityLabel={
                    c.name + (earned ? ", exposé" : ", à découvrir")
                  }
                  style={{
                    flex: 1,
                    borderRadius: 18,
                    backgroundColor: colors.panel,
                    paddingVertical: 10,
                    borderWidth: 1,
                    borderColor: choice === c ? colors.turquoise : colors.line,
                    gap: 6,
                    alignItems: "center",
                  }}
                >
                  <Artwork chapter={c} size={62} veiled={!earned} />
                  <Icon
                    name={earned ? "checkmark-circle" : "lock-closed-outline"}
                    size={16}
                    color={earned ? colors.turquoise : colors.muted}
                  />
                </Pressable>
              );
            })}
          </View>
          <Card>
            <Artwork
              key={choice.id}
              chapter={choice}
              size={166}
              veiled={!unlocked}
              reveal={unlocked}
            />
            <Badge tone={unlocked ? "turquoise" : "blue"}>
              {unlocked ? "Exposé" : "À découvrir"} · {choice.rarity}
            </Badge>
            <Text style={s.heading} accessibilityLiveRegion="polite">
              {choice.name}
            </Text>
            <Text style={s.caption}>{choice.period}</Text>
            <Text style={s.body}>
              {unlocked
                ? choice.note
                : "Résous l’énigme « " +
                  choice.scene +
                  " » sur place, à l’étape " +
                  (choice.panel + 1) +
                  " de Lugdunum."}
            </Text>
            <SourceLink url={choice.source} />
          </Card>
          <Card>
            <Icon
              name={hasBadge(objects) ? "ribbon" : "ribbon-outline"}
              color={hasBadge(objects) ? colors.turquoise : colors.muted}
              size={32}
            />
            <Text style={s.heading}>{badge}</Text>
            <Text style={s.body}>
              {hasBadge(objects)
                ? "Badge obtenu · les trois pièces sont réunies."
                : "Réunis les trois pièces, en une ou plusieurs visites, pour obtenir le badge de cette salle."}
            </Text>
          </Card>
          {hasBadge(objects) && (
            <Card>
              <Mosaic
                volume={
                  !focused || live.playback || !live.foreground
                    ? 0
                    : live.prefs.volume
                }
              />
            </Card>
          )}
        </>
      )}
      <Button
        title="Voir les parcours"
        onPress={() => router.navigate("/(tabs)/parcours")}
      />
      <Text style={s.caption}>
        Cette collection est conservée sur ce téléphone. Les raretés et les
        illustrations sont des créations du jeu. Tous les objets sont virtuels.
        Ne prélève rien sur les sites.
      </Text>
    </Page>
  );
}
