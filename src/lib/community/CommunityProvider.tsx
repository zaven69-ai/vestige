import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { monuments } from "../../data/monuments";
import {
  communityTours,
  emptySocial,
  type SocialState,
  type CommunityItem,
} from "./model";
import { useSupabaseSession } from "../supabase/SessionProvider";
import { getRemoteRoutes, remoteRouteItem } from "../supabase/community";
import { createSocialStore } from "./store";
import { createDownloads, playableItems } from "./offline";

const downloads = createDownloads(
  AsyncStorage,
  new Map(monuments.map((p) => [p.id, p.name])),
);
const cacheError =
  "Étapes hors ligne indisponibles. Les autres données restent accessibles.";
const store = createSocialStore(
  AsyncStorage,
  new Set(monuments.map((p) => p.id)),
);
const initial = {
  state: emptySocial(),
  ready: true,
  error: "",
  store,
  remoteItems: [] as CommunityItem[],
  remoteError: "",
  offline: [] as CommunityItem[],
  offlineError: "",
  setOffline: async (_id: string, _keep: boolean) => {},
  clearOffline: async () => {},
  refreshRemote: async () => {},
  toursReady: false,
  update: (_s: SocialState) => {},
};
const Context = createContext(initial);
export function CommunityProvider({ children }: { children: React.ReactNode }) {
  const { session, ready: authReady } = useSupabaseSession();
  const account = session?.user.id;
  const [remote, setRemote] = useState<{
    account?: string;
    items: CommunityItem[];
    error?: string;
  }>({ items: [] });
  const [copies, setCopies] = useState<{
    account?: string;
    items: CommunityItem[];
    error?: string;
  }>({ items: [] });
  // A downloaded itinerary can start while the connection is still pending.
  const remoteReady =
    !account ||
    (copies.account === account &&
      (remote.account === account || copies.items.length > 0));
  const remoteItems =
    account && remote.account === account ? remote.items : initial.remoteItems;
  const remoteError =
    account && remote.account === account ? (remote.error ?? "") : "";
  const offline =
    account && copies.account === account ? copies.items : initial.offline;
  const offlineError =
    account && copies.account === account ? (copies.error ?? "") : "";
  const active = useRef<{ account?: string; request: number }>({ request: 0 });

  const refreshRemote = useCallback(async () => {
    const scope = active.current;
    if (!account || scope.account !== account) return;
    const request = ++scope.request;
    const current = () => scope === active.current && scope.request === request;
    let items: CommunityItem[];
    try {
      const routes = await getRemoteRoutes();
      items = routes.map((route) => remoteRouteItem(route, account));
    } catch (error) {
      if (!current()) return;
      setRemote((previous) => ({
        account,
        items: previous.account === account ? previous.items : [],
        error:
          "Chargement des parcours en ligne impossible. Actualisez le fil pour réessayer.",
      }));
      throw error;
    }
    if (!current()) return;
    // A failed request must never be treated as an empty list of publications.
    try {
      const available = await downloads.reconcile(account, items);
      if (current()) setCopies({ account, items: available });
    } catch {
      if (current()) setCopies({ account, items: [], error: cacheError });
    }
    if (current()) setRemote({ account, items });
  }, [account]);
  useEffect(() => {
    const scope = { account, request: 0 };
    active.current = scope;
    if (account) {
      void downloads
        .read(account)
        .then(
          (items) => {
            if (scope === active.current) setCopies({ account, items });
          },
          () => {
            if (scope === active.current)
              setCopies({ account, items: [], error: cacheError });
          },
        )
        .then(() => {
          if (scope === active.current) return refreshRemote();
        })
        .catch(() => {});
    }
    return () => {
      active.current = { request: 0 };
    };
  }, [account, refreshRemote]);

  const setOffline = useCallback(
    async (id: string, keep: boolean) => {
      const scope = active.current;
      if (!account || scope.account !== account) return;
      const item = remoteItems.find((route) => route.id === id);
      if (keep && (!item || remoteError))
        throw Error("Actualisez le fil avant de télécharger ce parcours.");
      const items =
        keep && item
          ? await downloads.save(account, item)
          : await downloads.remove(account, id);
      if (scope === active.current) setCopies({ account, items });
    },
    [account, remoteItems, remoteError],
  );
  const clearOffline = useCallback(async () => {
    const scope = active.current;
    if (!account || scope.account !== account) return;
    await downloads.clear(account);
    if (scope === active.current) setCopies({ account, items: [] });
  }, [account]);
  const [state, setState] = useState(emptySocial),
    [ready, setReady] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    void store
      .read()
      .then((s) => {
        if (alive) setState(s);
      })
      .catch(() => {
        if (alive)
          setError(
            "Stockage communautaire indisponible. Les données existantes sont conservées.",
          );
      })
      .finally(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, []);
  const update = useCallback((next: SocialState) => {
    setState(next);
    setError("");
  }, []);
  const value = useMemo(
    () => ({
      state,
      ready,
      error,
      store,
      update,
      remoteItems,
      remoteError,
      refreshRemote,
      offline,
      offlineError,
      setOffline,
      clearOffline,
      toursReady: ready && authReady && remoteReady,
    }),
    [
      state,
      ready,
      error,
      update,
      remoteItems,
      remoteError,
      refreshRemote,
      offline,
      offlineError,
      setOffline,
      clearOffline,
      authReady,
      remoteReady,
    ],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export const useCommunity = () => useContext(Context);
export function useCommunityTours() {
  const { state, remoteItems, offline, toursReady } = useCommunity();
  const account = useSupabaseSession().session?.user.id;
  const tours = useMemo(
    () =>
      communityTours(
        playableItems(state.items, state.hidden, account, remoteItems, offline),
        monuments,
      ),
    [state.items, state.hidden, account, remoteItems, offline],
  );
  return { tours, ready: toursReady };
}
