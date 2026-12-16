import type { LiveTour, VisitSession } from "./types.ts";
import { communityVisitId } from "../community/offline.ts";
import { checkedVisit } from "./session.ts";
export const LIVE_CHECKPOINTS_KEY = "vestige.live.tour-checkpoints.v1";
export type TourCheckpoints = {
  version: 1;
  activeTourId: string | null;
  sessions: Record<string, VisitSession>;
};
export const emptyCheckpoints = (): TourCheckpoints => ({
  version: 1,
  activeTourId: null,
  sessions: {},
});
export function readCheckpoints(
  raw: string | null,
  tours: LiveTour[],
): TourCheckpoints {
  if (raw === null) return emptyCheckpoints();
  const value = JSON.parse(raw);
  if (
    !value ||
    value.version !== 1 ||
    !value.sessions ||
    typeof value.sessions !== "object" ||
    Array.isArray(value.sessions) ||
    (value.activeTourId !== null && typeof value.activeTourId !== "string")
  )
    throw Error("Progression des parcours illisible. Données conservées.");
  for (const [id, s] of Object.entries(value.sessions)) {
    const tour = tours.find((t) => t.id === id);
    if (!tour && !communityVisitId(id))
      throw Error("Parcours sauvegardé inconnu. Données conservées.");
    checkedVisit(JSON.stringify(s), id, tour);
  }
  if (
    value.activeTourId !== null &&
    !Object.prototype.hasOwnProperty.call(value.sessions, value.activeTourId)
  )
    throw Error("Parcours actif invalide. Données conservées.");
  return value;
}
export function checkpoint(
  store: TourCheckpoints,
  session: VisitSession,
): TourCheckpoints {
  return {
    version: 1,
    activeTourId: session.tourId,
    sessions: { ...store.sessions, [session.tourId]: session },
  };
}

export function restoreTourState(
  saved: string | null,
  legacy: string | null,
  tours: LiveTour[],
) {
  const store = readCheckpoints(saved, tours);
  if (saved === null && legacy !== null) {
    const id = JSON.parse(legacy)?.tourId;
    const tour = tours.find((t) => t.id === id);
    if (!tour && (typeof id !== "string" || !communityVisitId(id)))
      throw Error("Parcours sauvegardé inconnu. Données conservées.");
    store.sessions[id] = checkedVisit(legacy, id, tour);
    store.activeTourId = id;
  }
  // An unavailable route (signed out, hidden, deleted or offline) must not
  // block other tours. Retain its progress, never substitute another tour.
  const active = store.activeTourId;
  if (active && !tours.some((t) => t.id === active)) store.activeTourId = null;
  return {
    store,
    session: store.activeTourId ? store.sessions[store.activeTourId] : null,
  };
}
