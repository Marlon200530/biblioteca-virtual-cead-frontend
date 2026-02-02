import { useEffect, useMemo, useState } from "react";
import { Material, MaterialKind, MaterialStatus, MaterialVisibility, PublicationType } from "@/types";
import { isPublicMaterialType } from "@/utils/formatters";
import { api } from "@/lib/api";
import { resolvePublicMaterialCoverUrl, resolvePublicMaterialPdfUrl } from "@/lib/urls";

type ApiMaterial = Partial<Material> & {
  id?: string;
  title?: string;
  titulo?: string;
  type?: string;
  tipo?: string;
  descricao?: string;
  kind?: string;
  visibility?: string;
  materialType?: string;
  material_type?: string;
  course?: string;
  curso?: string;
  year?: number;
  ano?: number;
  semester?: number;
  semestre?: number;
  created_at?: string;
  updated_at?: string;
  capa_path?: string;
  pdf_path?: string;
  status?: string;
  estado?: string;
};

function normalizeMaterial(item: ApiMaterial): Material | null {
  const rawType = (item.type ?? item.tipo ?? "").toString().toUpperCase();
  const kind = (item.kind ?? (rawType === "MODULO" ? "MODULO" : "PUBLICACAO")).toString().toUpperCase() as MaterialKind;
  const materialType = (item.materialType ?? item.material_type ?? (kind === "PUBLICACAO" ? rawType : undefined))?.toString().toUpperCase() as PublicationType | undefined;
  const status = (item.status ?? item.estado ?? "ATIVO").toString().toUpperCase() as MaterialStatus;
  const visibility = (item.visibility ?? "PUBLICO").toString().toUpperCase() as MaterialVisibility;
  const type = (kind === "MODULO" ? "MODULO" : materialType ?? rawType) as Material["type"];

  const title = item.title ?? item.titulo;
  if (!item.id || !title) return null;
  if (!isPublicMaterialType(type)) return null;
  if (status !== "ATIVO") return null;
  if (visibility !== "PUBLICO") return null;

  const coverUrl =
    item.imageUrl ?? (item.capa_path ? resolvePublicMaterialCoverUrl(item.id) : undefined);

  return {
    id: item.id,
    title,
    kind,
    materialType,
    type: type as Material["type"],
    visibility,
    status: status as Material["status"],
    course: item.course ?? item.curso ?? "—",
    year: item.year ?? item.ano,
    semester: item.semester ?? item.semestre,
    imageUrl: coverUrl,
    pdfUrl: item.pdfUrl ?? resolvePublicMaterialPdfUrl(item.id),
    createdAt: item.createdAt ?? item.created_at ?? new Date().toISOString().split("T")[0],
    isFavorite: false,
    description: item.description ?? item.descricao,
    pageCount: item.pageCount,
  };
}

export function usePublicMaterials() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const response = await api.publicMaterials.list({});
        const list = Array.isArray(response) ? response : response.data ?? [];
        const normalized = list
          .map((item) => normalizeMaterial(item))
          .filter((item): item is Material => Boolean(item));
        if (!cancelled) setMaterials(normalized);
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : "Erro ao carregar materiais.";
          setError(message);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const courses = useMemo(
    () => Array.from(new Set(materials.map((m) => m.course))).sort(),
    [materials]
  );

  return { materials, courses, isLoading, error };
}
