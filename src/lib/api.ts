type ApiError = {
  message?: string;
  code?: string;
};

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

function getAuthToken() {
  return localStorage.getItem("auth_token");
}

async function parseJson<T>(res: Response): Promise<T> {
  const text = await res.text();
  if (!text) return {} as T;
  return JSON.parse(text) as T;
}

async function apiFetch<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const token = getAuthToken();
  const url = typeof input === "string" ? `${API_BASE_URL}${input}` : input;
  const res = await fetch(url, {
    credentials: "include",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as ApiError | null;
    const message = data?.message || "Erro ao comunicar com o servidor.";
    const err = new Error(message) as Error & { code?: string };
    if (data?.code) err.code = data.code;
    throw err;
  }

  const payload = (await parseJson<unknown>(res)) as { data?: unknown };
  if (payload && typeof payload === "object" && "data" in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

async function apiFetchWithMeta<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const token = getAuthToken();
  const url = typeof input === "string" ? `${API_BASE_URL}${input}` : input;
  const res = await fetch(url, {
    credentials: "include",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as ApiError | null;
    const message = data?.message || "Erro ao comunicar com o servidor.";
    const err = new Error(message) as Error & { code?: string };
    if (data?.code) err.code = data.code;
    throw err;
  }

  return (await parseJson<T>(res)) as T;
}

function buildQuery(params: Record<string, string | number | boolean | undefined | null>) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    search.set(key, String(value));
  });
  const query = search.toString();
  return query ? `?${query}` : "";
}

export const api = {
  publicMaterials: {
    list: (params: Record<string, string | number | boolean | undefined | null>) =>
      apiFetchWithMeta<{ data?: unknown[]; meta?: { page: number; limit: number; total: number } }>(
        `/api/public/materials${buildQuery(params)}`
      ),
    get: (id: string) => apiFetch<unknown>(`/api/public/materials/${id}`),
    readerUrl: (id: string) => apiFetch<{ url: string }>(`/api/public/materials/${id}/reader-url`),
  },
  auth: {
    login: (payload: { codigo: string; password: string }) =>
      apiFetch<{ user: unknown; needsProfile?: boolean; needsPasswordChange?: boolean; token?: string }>(
        "/api/auth/login",
        {
        method: "POST",
        body: JSON.stringify(payload),
        }
      ),
    logout: () => apiFetch<void>("/api/auth/logout", { method: "POST" }),
    me: () => apiFetch<{ user: unknown; needsProfile?: boolean; needsPasswordChange?: boolean }>("/api/auth/me"),
  },
  profile: {
    complete: (payload: { curso: string; ano: number }) =>
      apiFetch<{ user: unknown }>("/api/me/complete-profile", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    changePassword: (payload: { currentPassword?: string; newPassword: string }) =>
      apiFetch<void>("/api/me/password", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    update: (payload: {
      curso?: string;
      ano?: number;
      nome?: string;
    }) =>
      apiFetch<{ user: unknown }>("/api/me", {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
  },
  meta: {
    courses: () => apiFetch<string[]>("/api/meta/courses"),
    years: () => apiFetch<number[]>("/api/meta/years"),
    semesters: () => apiFetch<number[]>("/api/meta/semesters"),
    academic: () => apiFetch<{ currentSemester: number }>("/api/meta/academic"),
    materialTypes: () => apiFetch<string[]>("/api/meta/material-types"),
  },
  courses: {
    list: () =>
      apiFetch<
        Array<{ id: string; name: string; active: boolean; duration_years: number; created_at: string; updated_at: string }>
      >("/api/courses"),
    create: (payload: { name: string; active?: boolean; durationYears?: number }) =>
      apiFetch<{ id: string; name: string; active: boolean; duration_years: number; created_at: string; updated_at: string }>(
        "/api/courses",
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      ),
    update: (id: string, payload: { name?: string; active?: boolean; durationYears?: number }) =>
      apiFetch<{ id: string; name: string; active: boolean; duration_years: number; created_at: string; updated_at: string }>(
        `/api/courses/${id}`,
        {
          method: "PATCH",
          body: JSON.stringify(payload),
        }
      ),
    remove: (id: string) => apiFetch<void>(`/api/courses/${id}`, { method: "DELETE" }),
  },
  academic: {
    get: () => apiFetch<{ currentSemester: number }>("/api/academic"),
    update: (payload: { currentSemester: number }) =>
      apiFetch<{ currentSemester: number }>("/api/academic", {
        method: "PUT",
        body: JSON.stringify(payload),
      }),
  },
  users: {
    list: (params: Record<string, string | number | boolean | undefined | null>) =>
      apiFetchWithMeta<{ data?: unknown[]; meta?: { page: number; limit: number; total: number } }>(
        `/api/users${buildQuery(params)}`
      ),
    create: (payload: Record<string, unknown>) =>
      apiFetch<unknown>(`/api/users`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    update: (id: string, payload: Record<string, unknown>) =>
      apiFetch<unknown>(`/api/users/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    resetPassword: (id: string, payload: { password: string }) =>
      apiFetch<void>(`/api/users/${id}/reset-password`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    remove: (id: string) =>
      apiFetch<void>(`/api/users/${id}`, { method: "DELETE" }),
    exportCsv: (params: Record<string, string | number | boolean | undefined | null>) =>
      apiFetchWithMeta<string>(`/api/users/export${buildQuery(params)}`),
    audit: (params: Record<string, string | number | boolean | undefined | null>) =>
      apiFetchWithMeta<{ data?: unknown[]; meta?: { page: number; limit: number; total: number } }>(
        `/api/users/audit${buildQuery(params)}`
      ),
    stats: () =>
      apiFetch<{
        total: number;
        active: number;
        inactive: number;
        admins: number;
        managers: number;
        users: number;
      }>(`/api/users/stats`),
  },
  materials: {
    list: (params: Record<string, string | number | boolean | undefined | null>) =>
      apiFetch<{ materials?: unknown[] } | unknown[]>(
        `/api/materials${buildQuery(params)}`
      ),
    listWithMeta: (params: Record<string, string | number | boolean | undefined | null>) =>
      apiFetchWithMeta<{ data?: unknown[]; meta?: { page: number; limit: number; total: number } }>(
        `/api/materials${buildQuery(params)}`
      ),
    get: (id: string) => apiFetch<unknown>(`/api/materials/${id}`),
    create: (payload: FormData) =>
      fetch(`${API_BASE_URL}/api/materials`, {
        method: "POST",
        credentials: "include",
        headers: {
          ...(getAuthToken() ? { Authorization: `Bearer ${getAuthToken()}` } : {}),
        },
        body: payload,
      }).then(async (res) => {
        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as ApiError | null;
          const err = new Error(data?.message || "Erro ao criar material.") as Error & { code?: string };
          if (data?.code) err.code = data.code;
          throw err;
        }
        const payload = (await parseJson<unknown>(res)) as { data?: unknown };
        if (payload && typeof payload === "object" && "data" in payload) {
          return (payload as { data: unknown }).data;
        }
        return payload;
      }),
    update: (id: string, payload: Record<string, unknown>) =>
      apiFetch<unknown>(`/api/materials/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    updateStatus: (id: string, status: string) =>
      apiFetch<unknown>(`/api/materials/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    remove: (id: string) =>
      apiFetch<void>(`/api/materials/${id}`, { method: "DELETE" }),
    readerUrl: (id: string) =>
      apiFetch<{ url: string }>(`/api/materials/${id}/reader-url`),
    myCourseModules: () => apiFetch<{ materials?: unknown[] } | unknown[]>("/api/materials/modules/my-course"),
    transversalThemes: () =>
      apiFetch<{ data?: unknown[]; meta?: { page: number; limit: number; total: number } }>(
        "/api/materials/temas-transversais"
      ),
  },
  favorites: {
    list: () => apiFetch<string[] | { favorites?: string[] }>("/api/favorites"),
    add: (materialId: string) =>
      apiFetch<void>(`/api/favorites/${materialId}`, { method: "POST" }),
    remove: (materialId: string) =>
      apiFetch<void>(`/api/favorites/${materialId}`, { method: "DELETE" }),
  },
  collections: {
    list: () =>
      apiFetch<
        Array<{
          id: string;
          name: string;
          description?: string | null;
          created_at: string;
          updated_at: string;
          material_ids: string[];
        }>
      >("/api/collections"),
    create: (payload: { name: string; description?: string; materialIds?: string[] }) =>
      apiFetch<{
        id: string;
        name: string;
        description?: string | null;
        created_at: string;
        updated_at: string;
        material_ids: string[];
      }>("/api/collections", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    update: (id: string, payload: { name?: string; description?: string; materialIds?: string[] }) =>
      apiFetch<{
        id: string;
        name: string;
        description?: string | null;
        created_at: string;
        updated_at: string;
        material_ids: string[];
      }>(`/api/collections/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    remove: (id: string) => apiFetch<void>(`/api/collections/${id}`, { method: "DELETE" }),
    addItem: (id: string, materialId: string) =>
      apiFetch<void>(`/api/collections/${id}/items`, {
        method: "POST",
        body: JSON.stringify({ materialId }),
      }),
    removeItem: (id: string, materialId: string) =>
      apiFetch<void>(`/api/collections/${id}/items/${materialId}`, { method: "DELETE" }),
  },
  readingProgress: {
    get: (materialId?: string) =>
      apiFetch<unknown>(
        `/api/reading-progress${buildQuery({ materialId })}`
      ),
    list: () => apiFetch<unknown[]>(`/api/reading-progress`),
    materials: (params: Record<string, string | number | boolean | undefined | null>) =>
      apiFetchWithMeta<{ data?: unknown[]; meta?: { page: number; limit: number; total: number } }>(
        `/api/reading-progress/materials${buildQuery(params)}`
      ),
    update: (materialId: string, payload: { currentPage: number; totalPages: number }) =>
      apiFetch<void>(`/api/reading-progress/${materialId}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      }),
  },
  readerNotes: {
    list: (materialId: string) =>
      apiFetch<
        Array<{
          id: string;
          material_id: string;
          page: number;
          text: string;
          created_at: string;
          updated_at: string;
        }>
      >(`/api/reader-notes${buildQuery({ materialId })}`),
    create: (payload: { materialId: string; page: number; text: string }) =>
      apiFetch<{
        id: string;
        material_id: string;
        page: number;
        text: string;
        created_at: string;
        updated_at: string;
      }>("/api/reader-notes", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    remove: (id: string) => apiFetch<void>(`/api/reader-notes/${id}`, { method: "DELETE" }),
  },
};
