import { chapters, LUGDUNUM } from "../../data/adventures/lugdunum.ts";
import { canDiscover, distance, type Fix, type Point } from "../game.ts";
import { validNavigationFix, navigationSpec } from "../navigation/walking.ts";
import type { LiveTour, VisitSession } from "../live/types.ts";
import { loadProgress, type ProgressDB } from "../progress.ts";

export type Attempt = {
  tour: LiveTour;
  session: VisitSession | null;
  arrived: boolean;
  preview: boolean;
  chapterId: string;
  answer: number;
};
export type Site = Point & { id: string; xp: number };
export type ClaimState = {
  fix: Fix | null;
  foreground: boolean;
  simulation: boolean;
  now: number;
};
export type CollectionResult =
  | { status: "saved" | "repeat"; xp: number }
  | { status: "wrong" | "unavailable" | "storage" | "gps" };

export function activeChapter(tour: LiveTour, session: VisitSession | null) {
  if (
    !session ||
    session.tourId !== LUGDUNUM ||
    session.endedAt !== null ||
    tour.id !== LUGDUNUM ||
    tour.community ||
    !tour.presenceRequired ||
    tour.stops.length !== chapters.length
  )
    return;
  const chapter = chapters[session.index];
  const stop = tour.stops[session.index];
  if (
    chapter &&
    stop?.poiId === chapter.poiId &&
    stop.history?.status === "documented"
  )
    return chapter;
}

export function checkAttempt(attempt: Attempt, site: Site, state: ClaimState) {
  const { session, tour, preview, answer, arrived, chapterId } = attempt;
  const chapter = activeChapter(tour, session);
  if (
    !session ||
    session.paused ||
    !chapter ||
    chapter.id !== chapterId ||
    site.id !== chapter.poiId ||
    preview ||
    state.simulation ||
    !state.foreground
  )
    return "unavailable";
  if (chapter.correct !== answer) return "wrong";
  const { fix, now } = state;
  if (
    !arrived ||
    !validNavigationFix(fix, now) ||
    fix.mocked ||
    !canDiscover(fix, site, now) ||
    fix.accuracy! > navigationSpec.arrivalAccuracy ||
    (fix.speed != null && (!Number.isFinite(fix.speed) || fix.speed > 3)) ||
    !(
      distance(fix, tour.stops[session.index].approach) <=
      navigationSpec.arrivalMeters
    )
  )
    return "gps";
  return "valid";
}

export async function initializeMuseum(db: ProgressDB) {
  await db.execAsync(
    "CREATE TABLE IF NOT EXISTS museum_v1 (object_id TEXT PRIMARY KEY, poi_id TEXT NOT NULL, earned_at INTEGER NOT NULL)",
  );
  return readCollection(db);
}
async function readCollection(db: ProgressDB) {
  const rows = await db.getAllAsync<{ object_id: string; poi_id: string }>(
    "SELECT object_id, poi_id FROM museum_v1 JOIN discoveries ON discoveries.id = museum_v1.poi_id ORDER BY earned_at, object_id",
  );
  return rows
    .filter((r) =>
      chapters.some((c) => c.id === r.object_id && c.poiId === r.poi_id),
    )
    .map((r) => r.object_id);
}

/** XP lives only in discoveries. Include the object and the original POI in a single transaction. */
export async function claimObject(
  db: ProgressDB,
  attempt: Attempt,
  site: Site,
  readState: () => ClaimState,
) {
  const check = () => checkAttempt(attempt, site, readState());
  const initial = check();
  if (initial !== "valid") return { status: initial } as const;
  const interrupted = new Error("Contexte de visite modifié");
  let snapshot:
    | {
        journal: Record<string, number>;
        xp: number;
        objects: string[];
        gained: number;
        repeat: boolean;
      }
    | undefined;
  try {
    await db.withExclusiveTransactionAsync(async (tx) => {
      const state = readState();
      if (checkAttempt(attempt, site, state) !== "valid") throw interrupted;
      const before = await loadProgress(tx);
      const prior = await readCollection(tx);
      await tx.runAsync(
        "INSERT OR IGNORE INTO discoveries (id, discovered_at, xp) VALUES (?, ?, ?)",
        site.id,
        state.now,
        site.xp,
      );
      await tx.runAsync(
        "INSERT OR IGNORE INTO museum_v1 (object_id, poi_id, earned_at) VALUES (?, ?, ?)",
        attempt.chapterId,
        site.id,
        state.now,
      );
      const progress = await loadProgress(tx);
      const objects = await readCollection(tx);
      if (!objects.includes(attempt.chapterId))
        throw Error("Objet non enregistré");
      if (check() !== "valid") throw interrupted;
      snapshot = {
        ...progress,
        objects,
        gained: progress.xp - before.xp,
        repeat: prior.includes(attempt.chapterId),
      };
    });
  } catch (error) {
    if (error === interrupted) return { status: "unavailable" } as const;
    throw error;
  }
  if (!snapshot) throw Error("Transaction incomplète");
  return { status: "ok", snapshot } as const;
}
