import React from "react";
import { router, useIsFocused } from "expo-router";
import { Rehearsal } from "../components/museum/Rehearsal";
import { useLive } from "../lib/live/LiveProvider";
export default function Essai() {
  const live = useLive();
  const focused = useIsFocused();
  return (
    <Rehearsal
      exit={() => router.back()}
      volume={
        !focused || live.playback || !live.foreground ? 0 : live.prefs.volume
      }
    />
  );
}
