import React, { useLayoutEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import type { ExplorerGuidance } from "../../hooks/useExplorerGuidance";
import { hasBadge, type Chapter } from "../../data/adventures/lugdunum";
import { useGame } from "../../lib/store";
import { playableAsset, editoriallyApproved } from "../../lib/live/eligibility";
import { liveAssets } from "../../data/live/vienneAntique";
import { Button, s } from "../ui";
import { ChapterPlay, SourceLink } from "./ChapterPlay";

export function GuidedChapter({
  guide,
  chapter,
  onNext,
}: {
  guide: ExplorerGuidance;
  chapter: Chapter;
  onNext: () => void;
}) {
  const { live, session, tour, stop, navigation, story } = guide;
  const { solve, objects, museumError, storageError, fix } = useGame();
  const [expanded, setExpanded] = useState(false);
  const locked =
    !guide.active || !live.foreground || !live.visible || session?.paused
      ? "Reprends la visite dans Explorer."
      : live.storageError || (!live.preview && (storageError || museumError))
        ? "Sauvegarde indisponible. Tu peux toujours lire les notices."
        : !live.preview &&
            (!navigation.arrived || fix?.mocked || (fix?.speed ?? 0) > 3)
          ? "À l’arrêt dans un espace autorisé, attends la confirmation GPS. Si le repère est inaccessible, passe cette étape dans les options."
          : undefined;
  const canWrite = useRef(false);
  useLayoutEffect(() => {
    canWrite.current = !locked && !live.preview;
    return () => {
      canWrite.current = false;
    };
  }, [locked, live.preview]);
  const audio = story && playableAsset(story, liveAssets);
  return (
    <ChapterPlay
      chapter={chapter}
      place={stop.history!.title}
      locked={locked}
      preview={live.preview}
      volume={
        live.playback || !live.foreground || !live.visible
          ? 0
          : live.prefs.volume
      }
      attempt={(answer) =>
        solve(
          {
            chapterId: chapter.id,
            answer,
            session,
            tour,
            arrived: navigation.arrived,
            preview: live.preview,
          },
          () => canWrite.current,
        )
      }
      badgeEarned={hasBadge(objects)}
      earnedIds={objects}
      next={onNext}
      extra={
        <View style={{ gap: 10 }}>
          <Text style={s.caption}>{stop.access}</Text>
          <Button
            title={
              expanded ? "Fermer le récit" : "Lire l’histoire et les sources"
            }
            secondary
            onPress={() => setExpanded((v) => !v)}
          />
          {expanded && (
            <>
              <Text style={s.body}>{stop.history!.text}</Text>
              {stop.history!.sources.map((url, i) => (
                <SourceLink
                  key={url}
                  url={url}
                  label={"Source de l’étape " + (i + 1)}
                />
              ))}
              {story && (editoriallyApproved(story) || __DEV__) && (
                <>
                  <Text style={s.heading}>
                    {editoriallyApproved(story)
                      ? "George"
                      : "George · brouillon non validé"}
                  </Text>
                  <Text style={s.body}>{story.script}</Text>
                </>
              )}
            </>
          )}
          {audio ? (
            <Button
              title={
                live.effectivePlaying && live.playback?.storyId === story?.id
                  ? "Pause"
                  : "Écouter George"
              }
              secondary
              onPress={() => {
                if (live.playback?.storyId !== story?.id)
                  live.playPoi(stop.poiId);
                else if (live.effectivePlaying) live.pauseAudio();
                else live.play();
              }}
            />
          ) : (
            <Text style={s.caption}>George · audio en préparation</Text>
          )}
        </View>
      }
    />
  );
}
