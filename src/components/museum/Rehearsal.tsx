import { Mosaic } from "./Mosaic";
import React, { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { chapters, prologue, title } from "../../data/adventures/lugdunum";
import { Badge, Button, s } from "../ui";
import { Triptych, FourviereCover } from "./Artwork";
import { ChapterPlay } from "./ChapterPlay";

/** No location, session or storage dependency. The guide and device journal stay untouched. */
export function Rehearsal({
  exit,
  volume = 1,
}: {
  exit?: () => void;
  volume?: number;
}) {
  const [index, setIndex] = useState(-1);
  const [sound, setSound] = useState(true);
  const chapter = chapters[index];
  if (chapter)
    return (
      <ChapterPlay
        key={chapter.id}
        chapter={chapter}
        place={["Musée Lugdunum", "Grand théâtre", "Odéon"][index]}
        preview
        volume={sound ? volume : 0}
        next={() => setIndex(index + 1)}
        nextLabel={
          index === chapters.length - 1
            ? "Voir l’exposition"
            : "Énigme suivante"
        }
      />
    );
  const end = index === chapters.length;
  return (
    <ScrollView
      style={s.page}
      contentContainerStyle={{
        padding: 22,
        gap: 20,
        maxWidth: 640,
        alignSelf: "center",
        width: "100%",
      }}
    >
      <Badge tone="turquoise">ESSAI / LYON · FOURVIÈRE</Badge>
      <Text accessibilityRole="header" style={s.title}>
        {end ? "Trois spectacles, une colline" : title}
      </Text>
      {end ? <Triptych /> : <FourviereCover />}
      <Text style={s.body}>
        {end
          ? "Le dauphin compte les tours de piste, les gradins gardent l’écho des comédies et les marbres de l’odéon évoquent la musique. Tu as réuni les trois indices de Catia."
          : prologue}
      </Text>
      {end && <Mosaic volume={sound ? volume : 0} />}
      {end && (
        <View style={{ gap: 8 }}>
          {chapters.map((item) => (
            <Text key={item.id} style={s.rowTitle}>
              0{item.panel + 1} · {item.name}
            </Text>
          ))}
        </View>
      )}
      <Text style={s.caption}>
        {end
          ? "Pour exposer ces objets virtuels au musée, joue sur place dans l’application Vestige."
          : "Trois énigmes et un atelier de mosaïque. Cet essai hors ligne se joue sans GPS, sans gains et sans sauvegarde. Les illustrations sont des créations artistiques."}
      </Text>
      <Button
        title={end ? "Rejouer les énigmes" : "Commencer l’essai"}
        onPress={() => setIndex(0)}
      />
      {end && exit && (
        <Button title="Retour aux parcours" secondary onPress={exit} />
      )}
      <Button
        title={sound ? "Son de découverte activé" : "Son de découverte coupé"}
        secondary
        onPress={() => setSound((v) => !v)}
      />
    </ScrollView>
  );
}
