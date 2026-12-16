import React, { useCallback, useMemo, useState } from "react";
import { AppState, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { monuments } from "../../data/monuments";
import { achievements } from "../../lib/achievements";
import { calendarBounds, challenges } from "../../lib/challenges";
import { useGame } from "../../lib/store";
import { Page, Card, Badge, ProgressBar, Icon, s } from "../../components/ui";
import { colors, theme } from "../../theme";

function useChallengeClock() {
  const [now, setNow] = useState(Date.now);
  useFocusEffect(
    useCallback(() => {
      let timer: ReturnType<typeof setTimeout>;
      function refresh() {
        clearTimeout(timer);
        const time = Date.now();
        setNow(time);
        timer = setTimeout(refresh, calendarBounds(time).tomorrow - time);
      }
      refresh();
      const subscription = AppState.addEventListener("change", (state) => {
        if (state === "active") refresh();
        else clearTimeout(timer);
      });
      return () => {
        clearTimeout(timer);
        subscription.remove();
      };
    }, []),
  );
  return now;
}

function Challenge({
  label,
  value,
  goal,
}: {
  label: string;
  value: number;
  goal: number;
}) {
  const done = value >= goal;
  return (
    <View style={{ gap: theme.space.xs }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: theme.space.sm,
        }}
      >
        <Icon
          name={done ? "checkmark-circle" : "ellipse-outline"}
          color={done ? colors.turquoise : colors.blue}
        />
        <Text style={[s.rowTitle, { flex: 1 }]}>{label}</Text>
        <Badge tone={done ? "turquoise" : "blue"}>
          {done ? "Réussi" : `${value} / ${goal}`}
        </Badge>
      </View>
      <ProgressBar
        value={Math.min(value, goal)}
        max={goal}
        label={label}
        tone={done ? "turquoise" : "blue"}
      />
    </View>
  );
}

export default function Defis() {
  const { journal, ready, storageError } = useGame();
  const now = useChallengeClock();
  const progress = useMemo(
    () => challenges(journal, monuments, now),
    [journal, now],
  );
  const badges = useMemo(() => achievements(journal, monuments), [journal]);
  const { day, week } = progress;
  return (
    <Page eyebrow="Défis" title="À votre rythme">
      {storageError && (
        <Text accessibilityRole="alert" style={s.body}>
          {storageError}
        </Text>
      )}
      {!ready ? (
        !storageError && <Text style={s.body}>Ouverture du carnet…</Text>
      ) : (
        <>
          <Card>
            <Text accessibilityRole="header" style={s.heading}>
              Au fil des jours
            </Text>
            {day.goal > 0 && (
              <Challenge label="Un nouveau lieu aujourd’hui" {...day} />
            )}
            {week.goal > 0 && (
              <Challenge
                label={
                  week.goal === 2
                    ? "Deux nouveaux lieux cette semaine"
                    : "Un nouveau lieu cette semaine"
                }
                {...week}
              />
            )}
            {progress.complete && (
              <Text style={s.body}>
                Votre carnet couvre tous les lieux proposés.
              </Text>
            )}
            <Text style={s.caption}>
              Chaque lieu compte une fois, le jour de sa découverte. La semaine
              commence le lundi. Vous gardez vos succès et vos XP, même pendant
              une pause.
            </Text>
          </Card>

          <Card>
            <Text accessibilityRole="header" style={s.heading}>
              Vos grades par ville
            </Text>
            {progress.cities.map(({ city, count, rank, next }) => (
              <View key={city} style={{ gap: theme.space.xs }}>
                <Text style={s.rowTitle}>
                  {city} · {count} {count > 1 ? "lieux" : "lieu"}
                </Text>
                {rank && <Badge tone="turquoise">{rank}</Badge>}
                {next && (
                  <>
                    <ProgressBar
                      value={count}
                      max={next.threshold}
                      label={`${city} · ${next.title}`}
                    />
                    <Text style={s.caption}>
                      {next.title}{" "}
                      {next.threshold === 1
                        ? "dès la première découverte"
                        : `à ${next.threshold} découvertes`}
                    </Text>
                  </>
                )}
              </View>
            ))}
            <Text style={s.caption}>
              Restez dans les espaces publics accessibles. Si un lieu est fermé,
              poursuivez votre balade.
            </Text>
          </Card>

          {progress.periods.length > 0 && (
            <Card>
              <Text accessibilityRole="header" style={s.heading}>
                Époques du carnet
              </Text>
              {progress.periods.map(({ name, count }) => (
                <Text key={name} style={s.body}>
                  {name} · {count} {count === 1 ? "lieu" : "lieux"}
                </Text>
              ))}
              <Text style={s.caption}>
                D’après les périodes indiquées sur les fiches. Les datations à
                vérifier restent hors du décompte.
              </Text>
            </Card>
          )}

          <Text accessibilityRole="header" style={s.heading}>
            Succès permanents
          </Text>
          {badges.map((c) => (
            <Card key={c.id}>
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  gap: theme.space.xs,
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <Icon
                  name={c.value >= c.goal ? "ribbon" : "ribbon-outline"}
                  color={c.value >= c.goal ? colors.turquoise : colors.violet}
                  size={30}
                />
                <Badge tone={c.value >= c.goal ? "turquoise" : "violet"}>
                  {c.value >= c.goal
                    ? "Succès débloqué"
                    : `${c.value} / ${c.goal}`}
                </Badge>
              </View>
              <Text style={s.heading}>{c.title}</Text>
              <Text style={s.body}>{c.description}</Text>
              <ProgressBar
                value={Math.min(c.value, c.goal)}
                max={c.goal}
                label={c.title}
                tone={c.value >= c.goal ? "turquoise" : "violet"}
              />
            </Card>
          ))}
        </>
      )}
    </Page>
  );
}
