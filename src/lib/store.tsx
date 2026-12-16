import {
  initializeMuseum,
  claimObject,
  activeChapter,
  type Attempt,
  type CollectionResult,
} from "./museum/rewards";
import { useSimulationController } from "./developer/DeveloperLocation";
import { initializeProgress, loadProgress, recordDiscovery } from "./progress";
import { progressDatabase } from "./progressDatabase";
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { AppState } from "react-native";
import { monuments } from "../data/monuments";
import { Fix, canDiscover } from "./game";
type Journal = Record<string, number>;
type State = {
  journal: Journal;
  ready: boolean;
  storageError: string | null;
  fix: Fix | null;
  gps: string;
  requestGPS: () => Promise<void>;
  discover: (
    id: string,
  ) => Promise<"ok" | "already" | "gps" | "storage" | "simulation">;
  xp: number;
  objects: string[];
  museumError: boolean;
  solve: (
    attempt: Attempt,
    currentStage: () => boolean,
  ) => Promise<CollectionResult>;
};
const Context = createContext<State | null>(null);
const KEY = "vestige.journal.v1";
export function GameProvider({ children }: { children: React.ReactNode }) {
  const simulation = useSimulationController();
  const [xp, setXP] = useState(0);
  const [journal, setJournal] = useState<Journal>({});
  const journalRef = useRef<Journal>({});
  const [ready, setReady] = useState(false),
    [storageError, setStorageError] = useState<string | null>(null);
  const [fix, setFix] = useState<Fix | null>(null),
    [gps, setGPS] = useState("GPS inactif");
  const watch = useRef<Location.LocationSubscription | null>(null),
    generation = useRef(0),
    mounted = useRef(true);
  const [objects, setObjects] = useState<string[]>([]);
  const [museumError, setMuseumError] = useState(false);
  const lastDeviceFix = useRef<Fix | null>(null);
  const updateDeviceFix = useCallback((value: Fix | null) => {
    lastDeviceFix.current = value;
    setFix(value);
  }, []);
  const saving = useRef(false);
  useEffect(() => {
    progressDatabase()
      .then(async (db) => {
        await initializeProgress(
          db,
          () => AsyncStorage.getItem(KEY),
          monuments,
        );
        const snapshot = await loadProgress(db);
        journalRef.current = snapshot.journal;
        setJournal(snapshot.journal);
        setXP(snapshot.xp);
        try {
          setObjects(await initializeMuseum(db));
        } catch {
          // A museum failure must not lock older saves or the rest of Explorer.
          setMuseumError(true);
        }
        setReady(true);
      })
      .catch(() =>
        setStorageError(
          "Carnet illisible. Relancez l’application pour réessayer. Les découvertes sont suspendues afin de préserver vos données.",
        ),
      );
  }, []);
  const requestGPS = useCallback(async () => {
    const token = ++generation.current;
    watch.current?.remove();
    watch.current = null;
    updateDeviceFix(null);
    setGPS("Recherche du GPS…");
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!mounted.current || token !== generation.current) return;
      if (permission.status !== "granted") {
        setGPS("Localisation refusée · activez-la dans Réglages");
        return;
      }
      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!mounted.current || token !== generation.current) return;
      if (!servicesEnabled) {
        setGPS("Services de localisation désactivés");
        return;
      }
      const subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          distanceInterval: 0,
          timeInterval: 5000,
        },
        (location) => {
          if (mounted.current && token === generation.current) {
            updateDeviceFix({
              mocked: location.mocked,
              latitude: location.coords.latitude,
              longitude: location.coords.longitude,
              accuracy: location.coords.accuracy,
              heading: location.coords.heading,
              speed: location.coords.speed,
              timestamp: location.timestamp,
            });
            setGPS("GPS actif");
          }
        },
        () => {
          if (mounted.current && token === generation.current) {
            updateDeviceFix(null);
            setGPS("GPS indisponible · réessayez");
          }
        },
      );
      if (mounted.current && token === generation.current)
        watch.current = subscription;
      else subscription.remove();
    } catch {
      if (mounted.current && token === generation.current) {
        updateDeviceFix(null);
        setGPS("GPS indisponible · réessayez");
      }
    }
  }, [updateDeviceFix]);
  useEffect(() => {
    mounted.current = true;
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") {
        generation.current++;
        watch.current?.remove();
        watch.current = null;
        updateDeviceFix(null);
        setGPS("GPS en pause");
      } else {
        void Location.getForegroundPermissionsAsync()
          .then((p) => {
            if (p.granted && mounted.current) void requestGPS();
          })
          .catch(() => {
            if (mounted.current) setGPS("GPS indisponible · réessayez");
          });
      }
    });
    return () => {
      mounted.current = false;
      watch.current?.remove();
      sub.remove();
    };
  }, [requestGPS, updateDeviceFix]);
  const solve: State["solve"] = async (attempt, currentStage) => {
    if (!ready || storageError || museumError || saving.current)
      return { status: "storage" };
    const chapter = activeChapter(attempt.tour, attempt.session);
    const site = monuments.find((m) => m.id === chapter?.poiId);
    if (
      !site ||
      !simulation.canCommitRealProgress() ||
      attempt.preview ||
      !currentStage()
    )
      return { status: "unavailable" };
    const epoch = simulation.getSnapshot().epoch;
    const generationAtStart = generation.current;
    saving.current = true;
    try {
      const result = await claimObject(
        await progressDatabase(),
        attempt,
        site,
        () => ({
          now: Date.now(),
          fix: lastDeviceFix.current,
          foreground:
            mounted.current &&
            AppState.currentState === "active" &&
            generation.current === generationAtStart &&
            currentStage(),
          simulation:
            !simulation.canCommitRealProgress() ||
            simulation.getSnapshot().epoch !== epoch,
        }),
      );
      if (result.status !== "ok") return { status: result.status };
      const next = result.snapshot;
      journalRef.current = next.journal;
      setJournal(next.journal);
      setXP(next.xp);
      setObjects(next.objects);
      return { status: next.repeat ? "repeat" : "saved", xp: next.gained };
    } catch {
      return { status: "storage" };
    } finally {
      saving.current = false;
    }
  };

  const discover: State["discover"] = async (id) => {
    if (!simulation.canCommitRealProgress()) return "simulation";
    if (!ready || storageError || saving.current) return "storage";
    if (journalRef.current[id]) return "already";
    const monument = monuments.find((m) => m.id === id);
    if (!monument || !canDiscover(fix, monument)) return "gps";
    const next = { ...journalRef.current, [id]: Date.now() };
    saving.current = true;
    try {
      const database = await progressDatabase();
      if (!simulation.canCommitRealProgress()) return "simulation";
      await recordDiscovery(database, id, next[id], monument.xp);
      journalRef.current = next;
      setJournal(next);
      setXP((value) => value + monument.xp);
      return "ok";
    } catch {
      setStorageError(
        "Échec de sauvegarde. Aucun XP ajouté. Relancez l’application pour réessayer.",
      );
      return "storage";
    } finally {
      saving.current = false;
    }
  };

  return (
    <Context.Provider
      value={{
        journal,
        objects,
        museumError,
        solve,
        ready,
        storageError,
        fix,
        gps,
        requestGPS,
        discover,
        xp,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useGame() {
  const context = useContext(Context);
  if (!context) throw new Error("GameProvider manquant");
  return context;
}
