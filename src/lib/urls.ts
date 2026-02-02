const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";
const ASSET_BASE_URL = import.meta.env.VITE_ASSETS_BASE_URL ?? "";

export const getApiBaseUrl = () => {
  if (API_BASE_URL) return API_BASE_URL;
  if (typeof window !== "undefined") return window.location.origin;
  return "";
};

export const getAssetBaseUrl = () => {
  if (ASSET_BASE_URL) return ASSET_BASE_URL;
  if (API_BASE_URL) return API_BASE_URL;
  if (typeof window !== "undefined") return window.location.origin;
  return "";
};

export const resolveAssetUrl = (path?: string) => {
  if (!path) return undefined;
  if (path.startsWith("http")) return path;
  const base = getAssetBaseUrl();
  if (!base) return path.startsWith("/") ? path : `/${path}`;
  return path.startsWith("/") ? `${base}${path}` : `${base}/${path}`;
};

export const resolveMaterialCoverUrl = (id?: string) => {
  if (!id) return undefined;
  const base = getApiBaseUrl();
  const path = `/api/materials/${id}/cover`;
  return base ? `${base}${path}` : path;
};

export const resolveMaterialPdfUrl = (id?: string) => {
  if (!id) return undefined;
  const base = getApiBaseUrl();
  const path = `/api/materials/${id}/pdf`;
  return base ? `${base}${path}` : path;
};

export const resolvePublicMaterialCoverUrl = (id?: string) => {
  if (!id) return undefined;
  const base = getApiBaseUrl();
  const path = `/api/public/materials/${id}/cover`;
  return base ? `${base}${path}` : path;
};

export const resolvePublicMaterialPdfUrl = (id?: string) => {
  if (!id) return undefined;
  const base = getApiBaseUrl();
  const path = `/api/public/materials/${id}/pdf`;
  return base ? `${base}${path}` : path;
};
