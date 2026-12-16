import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { badge, chapters, type Chapter } from "../../data/adventures/lugdunum";
import type { CollectionResult } from "../../lib/museum/rewards";
import { colors, theme } from "../../theme";
import { Badge, Button, s } from "../ui";
import { Artwork } from "./Artwork";
import { DiscoverySound } from "./DiscoverySound";

type Success = { status: "trial" } | { status: "saved" | "repeat"; xp: number };
export function SourceLink({
  url,
  label = "Lire la notice du musée",
}: {
  url: string;
  label?: string;
}) {
  return (
    <Pressable
      accessibilityRole="link"
      style={{ minHeight: 44, justifyContent: "center" }}
      onPress={() =>
        void Linking.openURL(url).catch(() =>
          Alert.alert(
            "Source indisponible",
            "La notice reste lisible ici. Réessayez le lien avec une connexion.",
          ),
        )
      }
    >
      <Text style={{ color: colors.turquoise, fontWeight: "600" }}>
        {label}
      </Text>
    </Pressable>
  );
}

export function ChapterPlay({
  chapter,
  place,
  preview,
  locked,
  attempt,
  next,
  badgeEarned,
  earnedIds,
  volume,
  extra,
  nextLabel,
}: {
  chapter: Chapter;
  place: string;
  preview: boolean;
  locked?: string;
  attempt?: (answer: number) => Promise<CollectionResult>;
  next: () => void;
  badgeEarned?: boolean;
  earnedIds?: readonly string[];
  volume: number;
  extra?: React.ReactNode;
  nextLabel?: string;
}) {
  const [solved, setSolved] = useState<Success | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [miss, setMiss] = useState<number | null>(null);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const started = useRef(false);
  const last = chapter.panel === chapters.length - 1;
  useEffect(() => {
    if (solved) scroll.current?.scrollTo({ y: 0, animated: false });
  }, [solved]);
  async function answer(choice: number) {
    if (solved || locked || started.current) return;
    if (choice !== chapter.correct) {
      setMiss(choice);
      setMessage(chapter.hint);
      return;
    }
    started.current = true;
    setMessage("");
    setMiss(null);
    if (preview) {
      setSolved({ status: "trial" });
      return;
    }
    setBusy(true);
    try {
      const result = await attempt?.(choice);
      if (result?.status === "saved" || result?.status === "repeat")
        setSolved(result);
      else if (result?.status === "storage")
        setMessage(
          "Le musée est indisponible. Réessaie ou poursuis la visite sans objet.",
        );
      else
        setMessage(
          "La position ou la visite a changé. Vérifie le guidage à l’arrêt avant de réessayer.",
        );
    } catch {
      setMessage("Sauvegarde interrompue. Vérifie ton carnet, puis réessaie.");
    } finally {
      started.current = false;
      setBusy(false);
    }
  }
  return (
    <ScrollView
      ref={scroll}
      style={{ flex: 1 }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.line}>
        {chapters.map((item) => (
          <View
            key={item.id}
            style={[
              styles.track,
              {
                backgroundColor:
                  (preview
                    ? item.panel < chapter.panel
                    : earnedIds?.includes(item.id)) ||
                  (item === chapter && solved)
                    ? colors.turquoise
                    : item === chapter
                      ? colors.coral
                      : colors.line,
              },
            ]}
          />
        ))}
      </View>
      <View style={styles.line}>
        <Text style={[s.eyebrow, { flex: 1 }]}>
          {preview ? "ESSAI" : "LUGDUNUM"} / 0{chapter.panel + 1} · {place}
        </Text>
        <Badge tone={preview ? "blue" : "turquoise"}>
          {preview ? "Sans gains" : locked ? "Guidage" : "Sur place"}
        </Badge>
      </View>
      {solved ? (
        <>
          {solved.status !== "repeat" && (
            <DiscoverySound volume={volume} />
          )}
          <Artwork chapter={chapter} size={188} reveal />
          <View style={{ alignItems: "center", gap: 6 }}>
            <Text style={styles.kicker}>
              {solved.status === "trial"
                ? "APERÇU DE L’OBJET"
                : solved.status === "repeat"
                  ? "DÉJÀ AU MUSÉE"
                  : "NOUVEL OBJET"}
            </Text>
            <Text
              accessibilityRole="header"
              accessibilityLiveRegion="polite"
              style={[s.title, styles.center]}
            >
              {chapter.name}
            </Text>
            <Text style={[s.caption, styles.center]}>
              {chapter.period} · {chapter.rarity}
            </Text>
          </View>
          <Text style={s.body}>{chapter.reveal}</Text>
          {solved.status !== "trial" && (
            <Text style={{ color: colors.turquoise, fontWeight: "700" }}>
              {solved.xp > 0
                ? "+" + solved.xp + " XP · lieu ajouté au carnet"
                : "Lieu déjà inscrit au carnet · XP conservés"}
            </Text>
          )}
          {badgeEarned && !preview && (
            <View style={styles.prize}>
              <Text style={styles.kicker}>COLLECTION COMPLÈTE</Text>
              <Text style={s.heading}>Badge « {badge} »</Text>
              <Text style={s.body}>
                Restaure la mosaïque dans l’atelier de Catia, ouvert dans Carnet
                → Mon musée.
              </Text>
            </View>
          )}
          {last && !badgeEarned && !preview && (
            <Text style={s.caption}>
              Retrouve les pièces manquantes dans ton musée. Tu pourras
              reprendre les énigmes lors d’une autre visite.
            </Text>
          )}
          {locked && (
            <Text accessibilityRole="alert" style={s.body}>
              {locked}
            </Text>
          )}
          <Button
            title={
              nextLabel ?? (last ? "Terminer l’aventure" : "Étape suivante")
            }
            onPress={next}
            disabled={!!locked}
          />
          <Text style={s.caption}>
            Illustration artistique · objet virtuel. Ne prélève rien sur le
            site.
          </Text>
          <Text style={s.body}>{chapter.note}</Text>
        </>
      ) : (
        <>
          <Text accessibilityRole="header" style={s.title}>
            {chapter.scene}
          </Text>
          <Text style={s.body}>{chapter.clue}</Text>
          <Text style={s.heading}>{chapter.question}</Text>
          {locked && (
            <Text
              accessibilityLiveRegion="polite"
              style={[s.body, { color: colors.coral }]}
            >
              {locked}
            </Text>
          )}
          {chapter.choices.map((choice, i) => (
            <Pressable
              key={choice}
              disabled={busy || !!locked}
              accessibilityRole="button"
              accessibilityState={{ disabled: busy || !!locked }}
              onPress={() => void answer(i)}
              style={({ pressed }) => [
                styles.option,
                { opacity: locked ? 0.65 : 1 },
                pressed && { backgroundColor: colors.raised },
                miss === i && { borderColor: colors.coral },
              ]}
            >
              <Text style={styles.letter}>{["A", "B", "C"][i]}</Text>
              <Text
                style={[
                  s.body,
                  { color: colors.ink, fontWeight: "600", flex: 1 },
                ]}
              >
                {choice}
              </Text>
            </Pressable>
          ))}
          {!!message && (
            <View style={styles.prize} accessibilityLiveRegion="polite">
              <Text style={styles.kicker}>
                {miss !== null ? "INDICE DE CATIA" : "VALIDATION EN ATTENTE"}
              </Text>
              <Text style={s.body}>{message}</Text>
            </View>
          )}
          {busy && <Text style={s.caption}>Ouverture de la vitrine…</Text>}
        </>
      )}
      <SourceLink url={chapter.source} />
      {extra}
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  content: {
    padding: 20,
    paddingBottom: 36,
    gap: 14,
    maxWidth: 640,
    alignSelf: "center",
    width: "100%",
  },
  line: { flexDirection: "row", alignItems: "center", gap: 8 },
  track: { height: 4, flex: 1, borderRadius: 4 },
  option: {
    flexDirection: "row",
    gap: 16,
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 54,
    borderWidth: 1,
    borderRadius: 16,
    borderColor: colors.line,
    backgroundColor: colors.panel,
  },
  letter: { fontSize: 15, fontWeight: "800", color: colors.turquoise },
  prize: {
    padding: 16,
    borderRadius: 16,
    gap: 8,
    backgroundColor: colors.raised,
  },
  kicker: { ...theme.type.label, color: "#F4D398" },
  center: { textAlign: "center" },
});
