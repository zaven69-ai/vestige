import { FourviereCover } from "../../components/museum/Artwork";
import {
  LUGDUNUM,
  title,
  prologue,
  collectedCount,
} from "../../data/adventures/lugdunum";
import { useGame } from "../../lib/store";
import { router } from "expo-router";
import { AdventureCard } from "../../components/live/AdventureCard";
import { lyonAdventures } from "../../data/adventures";
import React from "react";
import { Text, View } from "react-native";
import { Page, Button, s } from "../../components/ui";
import { TourCard } from "../../components/live/TourCard";
import { guidedTours } from "../../data/live/tours";
const ordered = [...lyonAdventures].sort(
  (a, b) =>
    Number(b.id === LUGDUNUM) - Number(a.id === LUGDUNUM) ||
    Number(b.publication === "published") -
      Number(a.publication === "published"),
);
export default function Parcours() {
  const { objects } = useGame();
  return (
    <Page eyebrow="Lyon · Fourvière" title={title}>
      <AdventureCard
        adventure={ordered[0]}
        index={0}
        feature={
          <View style={{ gap: 12 }}>
            <FourviereCover />
            <Text style={s.body}>{prologue}</Text>
            <Text style={s.rowTitle}>
              3 énigmes · {collectedCount(objects)}/3 objets au musée
            </Text>
            <Text style={s.caption}>
              Objets virtuels uniquement. Ne prélève rien. Reste dans les
              espaces autorisés.
            </Text>
            <Button
              title="Essayer sans GPS"
              secondary
              onPress={() => router.push("/essai-lugdunum")}
            />
          </View>
        }
      />
      <Button
        secondary
        title="Communauté · créer et importer des parcours"
        onPress={() => router.push("/communaute")}
      />
      <Text style={s.heading}>Vienne · sur les traces de Vienna</Text>
      {guidedTours
        .filter((t) => t.id !== "trail-lyon")
        .map((tour) => (
          <TourCard key={tour.id} tour={tour} />
        ))}
      <Text style={s.heading}>Lyon · autres aventures</Text>
      {ordered.slice(1).map((adventure, index) => (
        <AdventureCard
          key={adventure.id}
          adventure={adventure}
          index={index + 1}
        />
      ))}
    </Page>
  );
}
