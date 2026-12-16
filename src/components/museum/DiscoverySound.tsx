import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useEffect, useRef } from "react";
import { AppState } from "react-native";

// Local composed cue, no recording, no background audio and no global audio-mode change.
export function DiscoverySound({ volume }: { volume: number }) {
  const player = useAudioPlayer(require("../../../assets/museum/accord.mp3"));
  const { isLoaded } = useAudioPlayerStatus(player);
  const started = useRef(false);
  useEffect(() => {
    // A muted or interrupted reveal is consumed. Returning to the screen must
    // never replay a cue over a narration or another app's audio.
    if (!(volume > 0) || AppState.currentState !== "active") {
      started.current = true;
      if (isLoaded) player.pause();
      return;
    }
    if (!isLoaded || started.current) return;
    started.current = true;
    playCue(player, volume);
  }, [isLoaded, player, volume]);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") {
        started.current = true;
        player.pause();
      }
    });
    return () => sub.remove();
  }, [player]);
  return null;
}

function playCue(player: ReturnType<typeof useAudioPlayer>, volume: number) {
  player.volume = Math.min(1, Math.max(0, volume));
  player.play();
}
