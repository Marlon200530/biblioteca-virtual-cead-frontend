import { useCallback, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { Collection } from "@/types";
import { SharedCollectionPayload, decodeSharePayload } from "@/utils/collectionsStorage";

type ApiCollection = {
  id: string;
  name: string;
  description?: string | null;
  created_at: string;
  updated_at: string;
  material_ids: string[];
};

export function useCollections() {
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [lastLoadedAt, setLastLoadedAt] = useState<number | null>(null);

  const CACHE_TTL_MS = 5 * 60 * 1000;

  const mapCollection = useCallback((item: ApiCollection): Collection => {
    return {
      id: item.id,
      name: item.name,
      description: item.description ?? undefined,
      materialIds: item.material_ids ?? [],
      createdAt: item.created_at,
      updatedAt: item.updated_at,
    };
  }, []);

  const refresh = useCallback(async (options?: { force?: boolean }) => {
    const now = Date.now();
    const isFresh = lastLoadedAt ? now - lastLoadedAt < CACHE_TTL_MS : false;
    if (!options?.force && loaded && isFresh) return;
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const list = await api.collections.list();
      setCollections(list.map(mapCollection));
      setLoaded(true);
      setLastLoadedAt(Date.now());
    } catch {
      setCollections([]);
      setError("Não foi possível carregar as coleções.");
    } finally {
      setLoading(false);
    }
  }, [mapCollection, loaded, loading, lastLoadedAt]);

  const create = useCallback(
    async (payload: { name: string; description?: string; materialIds?: string[] }) => {
      const created = await api.collections.create(payload);
      const mapped = mapCollection(created);
      setCollections((prev) => [mapped, ...prev]);
      return mapped;
    },
    [mapCollection]
  );

  const update = useCallback(
    async (id: string, patch: Partial<Pick<Collection, "name" | "description" | "materialIds">>) => {
      const updated = await api.collections.update(id, patch);
      const mapped = mapCollection(updated);
      setCollections((prev) => prev.map((item) => (item.id === id ? mapped : item)));
      return mapped;
    },
    [mapCollection]
  );

  const remove = useCallback(async (id: string) => {
    await api.collections.remove(id);
    setCollections((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addMaterial = useCallback(async (id: string, materialId: string) => {
    await api.collections.addItem(id, materialId);
    setCollections((prev) =>
      prev.map((item) =>
        item.id === id && !item.materialIds.includes(materialId)
          ? {
              ...item,
              materialIds: [...item.materialIds, materialId],
              updatedAt: new Date().toISOString(),
            }
          : item
      )
    );
  }, []);

  const removeMaterial = useCallback(async (id: string, materialId: string) => {
    await api.collections.removeItem(id, materialId);
    setCollections((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              materialIds: item.materialIds.filter((mid) => mid !== materialId),
              updatedAt: new Date().toISOString(),
            }
          : item
      )
    );
  }, []);

  const isInCollection = useCallback(
    (id: string, materialId: string) => {
      return collections.some((collection) => collection.id === id && collection.materialIds.includes(materialId));
    },
    [collections]
  );

  const importShared = useCallback(
    async (payload: SharedCollectionPayload) => {
      const collection = await create({
        name: payload.name,
        description: payload.description,
        materialIds: payload.materialIds,
      });
      return collection;
    },
    [create]
  );

  const parseShared = useCallback((raw: string) => decodeSharePayload(raw), []);

  const sortedCollections = useMemo(
    () => [...collections].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [collections]
  );

  return {
    collections: sortedCollections,
    isLoaded: loaded,
    isLoading: loading,
    error,
    lastLoadedAt,
    create,
    update,
    remove,
    addMaterial,
    removeMaterial,
    isInCollection,
    importShared,
    parseShared,
    refresh,
  };
}
