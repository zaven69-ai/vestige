import type { CommunityItem } from "./model.ts";

// The keys and ordered public place IDs are device-only. Keep author data, free
// text, GPS fixes, media, access tokens and review fields out of this cache.
export type OfflineRoute = Pick<CommunityItem, "id" | "poiIds">;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
export const onlineTourId = (account: string, routeId: string) =>
  `online:${account}:${routeId}`;

export function communityVisitId(id: string) {
  // Previous versions used only the route UUID. No owner can be inferred.
  if (/^social-[\w-]{1,100}$/.test(id) || uuid.test(id)) return true;
  const parts = id.split(":");
  return (
    parts.length === 3 &&
    parts[0] === "online" &&
    uuid.test(parts[1]) &&
    uuid.test(parts[2])
  );
}

export function offlineItem(
  { id, poiIds }: OfflineRoute,
  names: ReadonlyMap<string, string>,
): CommunityItem {
  return {
    id,
    kind: "route",
    title: `${names.get(poiIds[0])} → ${names.get(poiIds[poiIds.length - 1])}`,
    text: "",
    period: "",
    category: "",
    audience: "",
    poiIds,
    photos: [],
    sources: [],
    photoConsent: false,
    author: { alias: "Communauté", avatar: "compass", bio: "", city: "" },
    owned: false,
    visibility: "local_published",
    contentStatus: "community_published_unverified",
    createdAt: 0,
    updatedAt: 0,
  };
}

export function createDownloads(
  storage: {
    getItem: (key: string) => Promise<string | null>;
    setItem: (key: string, value: string) => Promise<void>;
  },
  names: ReadonlyMap<string, string>,
) {
  function check({ id, poiIds }: OfflineRoute): OfflineRoute {
    if (
      typeof id !== "string" ||
      !uuid.test(id) ||
      !Array.isArray(poiIds) ||
      poiIds.length < 2 ||
      poiIds.length > 20 ||
      new Set(poiIds).size !== poiIds.length ||
      !poiIds.every((poi) => names.has(poi))
    )
      throw Error("Ces étapes ne sont pas disponibles dans ce catalogue.");
    return { id, poiIds: [...poiIds] };
  }
  let pending: Promise<unknown> = Promise.resolve();
  function run(
    account: string,
    edit?: (routes: OfflineRoute[]) => OfflineRoute[],
    reset = false,
  ) {
    const task = pending.then(async () => {
      if (!account) throw Error("Compte indisponible.");
      const key = "@vestige/offline-routes-v1/" + account;
      const raw = reset ? null : await storage.getItem(key);
      const input = raw === null ? [] : JSON.parse(raw);
      if (
        !Array.isArray(input) ||
        input.length > 50 ||
        new Set(input.map((i) => i.id)).size !== input.length
      )
        throw Error("Copies hors ligne illisibles.");
      const previous = input.map(check);
      const next = edit ? edit(previous) : previous;
      if (next.length > 50)
        throw Error(
          "Limite de 50 parcours hors ligne. Retirez d’abord une copie.",
        );
      if (reset || (edit && JSON.stringify(next) !== JSON.stringify(previous)))
        await storage.setItem(key, JSON.stringify(next));
      return next.map((route) => offlineItem(route, names));
    });
    pending = task.catch(() => {});
    return task;
  }
  return {
    read: (account: string) => run(account),
    save: (account: string, item: CommunityItem) =>
      run(account, (routes) => {
        if (
          item.kind !== "route" ||
          item.visibility !== "local_published" ||
          item.contentStatus !== "community_published_unverified"
        )
          throw Error("Seuls les parcours publiés peuvent être téléchargés.");
        return [check(item), ...routes.filter((route) => route.id !== item.id)];
      }),
    remove: (account: string, id: string) =>
      run(account, (routes) => routes.filter((route) => route.id !== id)),
    clear: (account: string) => run(account, undefined, true),
    reconcile: (account: string, fresh: CommunityItem[]) => {
      const current = new Map(
        fresh
          .filter(
            (r) => r.visibility === "local_published" && r.kind === "route",
          )
          .map((r) => [r.id, r]),
      );
      return run(account, (routes) =>
        routes.filter(({ id, poiIds }) => {
          const route = current.get(id);
          return (
            route &&
            route.poiIds.length === poiIds.length &&
            poiIds.every((poi, i) => route.poiIds[i] === poi)
          );
        }),
      );
    },
  };
}

export function playableItems(
  items: CommunityItem[],
  hidden: string[],
  account: string | undefined,
  remote: CommunityItem[],
  downloaded: CommunityItem[],
) {
  const local = items.filter((item) => !hidden.includes(item.id));
  if (!account) return local;
  const current = new Map(downloaded.map((item) => [item.id, item]));
  for (const item of remote) current.set(item.id, item);
  return [
    ...local,
    ...Array.from(current.values(), (item) => ({
      ...item,
      id: onlineTourId(account, item.id),
    })),
  ];
}
