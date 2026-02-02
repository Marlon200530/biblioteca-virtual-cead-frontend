export interface Collection {
  id: string;
  name: string;
  description?: string;
  materialIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface SharedCollectionPayload {
  name: string;
  description?: string;
  materialIds: string[];
}

const STORAGE_KEY = "cead:collections";

const isBrowser =
  typeof window !== "undefined" &&
  typeof window.localStorage !== "undefined";

const safeParse = <T>(raw: string | null, fallback: T): T => {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
};

const createId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `collection-${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

const writeCollections = (collections: Collection[]) => {
  if (!isBrowser) return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(collections));
};

export const readCollections = (): Collection[] => {
  if (!isBrowser) return [];
  const stored = safeParse<Collection[]>(localStorage.getItem(STORAGE_KEY), []);
  return stored.filter((item) => item && typeof item.id === "string" && typeof item.name === "string");
};

export const createCollection = (payload: {
  name: string;
  description?: string;
  materialIds?: string[];
}): { collections: Collection[]; collection: Collection } => {
  const now = new Date().toISOString();
  const collection: Collection = {
    id: createId(),
    name: payload.name.trim() || "Nova colecao",
    description: payload.description?.trim(),
    materialIds: Array.from(new Set(payload.materialIds ?? [])),
    createdAt: now,
    updatedAt: now,
  };
  const updated = [collection, ...readCollections()];
  writeCollections(updated);
  return { collections: updated, collection };
};

export const updateCollection = (
  id: string,
  patch: Partial<Pick<Collection, "name" | "description" | "materialIds">>
): Collection[] => {
  const updated = readCollections().map((item) => {
    if (item.id !== id) return item;
    return {
      ...item,
      name: patch.name?.trim() ?? item.name,
      description: patch.description?.trim() ?? item.description,
      materialIds: patch.materialIds ? Array.from(new Set(patch.materialIds)) : item.materialIds,
      updatedAt: new Date().toISOString(),
    };
  });
  writeCollections(updated);
  return updated;
};

export const deleteCollection = (id: string): Collection[] => {
  const updated = readCollections().filter((item) => item.id !== id);
  writeCollections(updated);
  return updated;
};

export const addMaterialToCollection = (id: string, materialId: string): Collection[] => {
  const updated = readCollections().map((item) => {
    if (item.id !== id) return item;
    const nextIds = new Set(item.materialIds);
    nextIds.add(materialId);
    return { ...item, materialIds: Array.from(nextIds), updatedAt: new Date().toISOString() };
  });
  writeCollections(updated);
  return updated;
};

export const removeMaterialFromCollection = (id: string, materialId: string): Collection[] => {
  const updated = readCollections().map((item) => {
    if (item.id !== id) return item;
    return {
      ...item,
      materialIds: item.materialIds.filter((mid) => mid !== materialId),
      updatedAt: new Date().toISOString(),
    };
  });
  writeCollections(updated);
  return updated;
};

const encodeBase64 = (value: string) => {
  if (typeof btoa !== "function") return "";
  if (typeof TextEncoder === "undefined") return btoa(value);
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
};

const decodeBase64 = (value: string) => {
  if (typeof atob !== "function") return "";
  const binary = atob(value);
  if (typeof TextDecoder === "undefined") return binary;
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
};

export const encodeSharePayload = (payload: SharedCollectionPayload): string => {
  return encodeBase64(JSON.stringify(payload));
};

export const decodeSharePayload = (raw: string): SharedCollectionPayload | null => {
  try {
    const decoded = decodeBase64(raw);
    if (!decoded) return null;
    const parsed = JSON.parse(decoded) as SharedCollectionPayload;
    if (!parsed || !parsed.name || !Array.isArray(parsed.materialIds)) return null;
    return parsed;
  } catch {
    return null;
  }
};
