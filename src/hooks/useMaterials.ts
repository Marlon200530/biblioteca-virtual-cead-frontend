import { useState, useEffect, useMemo } from 'react';
import { Material, FilterState, MaterialKind, PublicationType, MaterialVisibility, MaterialStatus } from '@/types';
import { normalizeText } from '@/utils/formatters';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { resolveMaterialCoverUrl, resolveMaterialPdfUrl } from '@/lib/urls';

interface UseMaterialsOptions {
  filters?: Partial<FilterState>;
  searchQuery?: string;
  favoritesOnly?: boolean;
  page?: number;
  limit?: number;
  recentOnly?: boolean;
}

interface UseMaterialsResult {
  materials: Material[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
  meta: { page: number; limit: number; total: number };
}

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
  autor?: string;
  ano_publicacao?: number;
  created_at?: string;
  updated_at?: string;
  capa_path?: string;
  pdf_path?: string;
  status?: string;
  estado?: string;
};

function normalizeMaterial(item: ApiMaterial): Material | null {
  const rawType = (item.type ?? item.tipo ?? '').toString().toUpperCase();
  const kind = (item.kind ?? (rawType === 'MODULO' ? 'MODULO' : 'PUBLICACAO')).toString().toUpperCase() as MaterialKind;
  const materialType = (item.materialType ?? item.material_type ?? (kind === 'PUBLICACAO' ? rawType : undefined))?.toString().toUpperCase() as PublicationType | undefined;
  const status = (item.status ?? item.estado ?? 'ATIVO').toString().toUpperCase() as MaterialStatus;
  const visibility = (item.visibility ?? 'PRIVADO').toString().toUpperCase() as MaterialVisibility;
  const type = (kind === 'MODULO' ? 'MODULO' : materialType ?? rawType) as Material['type'];

  const title = item.title ?? item.titulo;
  if (!item.id || !title) return null;

  const coverUrl =
    item.imageUrl ?? (item.capa_path ? resolveMaterialCoverUrl(item.id) : undefined);

  return {
    id: item.id,
    title,
    kind,
    materialType,
    type,
    visibility,
    status,
    course: item.course ?? item.curso ?? '—',
    year: item.year ?? item.ano,
    semester: item.semester ?? item.semestre,
    author: item.author ?? item.autor,
    publicationYear: item.publicationYear ?? item.ano_publicacao,
    imageUrl: coverUrl,
    pdfUrl: item.pdfUrl ?? resolveMaterialPdfUrl(item.id),
    createdAt: item.createdAt ?? item.created_at ?? new Date().toISOString().split('T')[0],
    isFavorite: item.isFavorite ?? false,
    description: item.description ?? item.descricao,
    pageCount: item.pageCount,
  };
}

export function useMaterials(options: UseMaterialsOptions = {}): UseMaterialsResult {
  const { filters, searchQuery, favoritesOnly, page = 1, limit = 20, recentOnly = false } = options;
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<Material[]>([]);
  const [meta, setMeta] = useState<{ page: number; limit: number; total: number }>({
    page,
    limit,
    total: 0,
  });
  const { isAuthenticated } = useAuth();

  const fetchMaterials = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const selectedType =
        filters?.type && filters.type !== 'all' ? String(filters.type).toUpperCase() : undefined;
      const kindParam = selectedType === 'MODULO' ? 'MODULO' : selectedType ? 'PUBLICACAO' : undefined;
      const materialTypeParam = selectedType && selectedType !== 'MODULO' ? selectedType : undefined;

      if (!isAuthenticated) {
        setData([]);
        return;
      }

      const response = recentOnly
        ? await api.readingProgress.materials({ page, limit })
        : await api.materials.listWithMeta({
            q: searchQuery,
            curso: filters?.course && filters?.course !== 'all' ? filters.course : undefined,
            ano: filters?.year && filters?.year !== 'all' ? filters.year : undefined,
            semestre: filters?.semester && filters?.semester !== 'all' ? filters.semester : undefined,
            kind: kindParam,
            materialType: materialTypeParam,
            sortBy: filters?.sortBy,
            page,
            limit,
          });
      const list = Array.isArray(response) ? response : (response as { data?: unknown[] })?.data ?? [];
      const responseMeta = (response as { meta?: { page: number; limit: number; total: number } })?.meta;
      const normalized = list
        .map((item) => normalizeMaterial(item))
        .filter((item): item is Material => Boolean(item));
      setData(normalized);
      if (responseMeta) {
        setMeta(responseMeta);
      } else {
        setMeta({ page, limit, total: normalized.length });
      }
    } catch (err) {
      setData([]);
      setError(err instanceof Error ? err.message : 'Erro desconhecido');
      setMeta({ page, limit, total: 0 });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMaterials();
  }, [
    isAuthenticated,
    filters?.course,
    filters?.year,
    filters?.semester,
    filters?.type,
    filters?.sortBy,
    searchQuery,
    page,
    limit,
    recentOnly,
  ]);

  const filteredMaterials = useMemo(() => {
    let result = [...data];

    // If backend flags favorites, allow filtering; otherwise skip.
    if (favoritesOnly && result.some((m) => m.isFavorite)) {
      result = result.filter((m) => m.isFavorite);
    }

    // Filter by search query
    if (searchQuery) {
      const query = normalizeText(searchQuery);
      result = result.filter(m => 
        normalizeText(m.title).includes(query) ||
        normalizeText(m.course ?? '').includes(query) ||
        (m.description ? normalizeText(m.description).includes(query) : false)
      );
    }

    // Apply filters
    if (filters) {
      if (filters.course && filters.course !== 'all') {
        result = result.filter(m => m.course === filters.course);
      }
      if (filters.year && filters.year !== 'all') {
        result = result.filter(m => m.year === parseInt(filters.year));
      }
      if (filters.semester && filters.semester !== 'all') {
        result = result.filter(m => m.semester === parseInt(filters.semester));
      }
      if (filters.type && filters.type !== 'all') {
        result = result.filter(m => m.type === filters.type);
      }

      // Sort
      if (filters.sortBy) {
        switch (filters.sortBy) {
          case 'az':
            result.sort((a, b) => a.title.localeCompare(b.title));
            break;
          case 'za':
            result.sort((a, b) => b.title.localeCompare(a.title));
            break;
          case 'recent':
            result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
            break;
          case 'oldest':
            result.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
            break;
        }
      }
    }

    return result;
  }, [data, filters, searchQuery, favoritesOnly]);

  return {
    materials: filteredMaterials,
    isLoading,
    error,
    refetch: fetchMaterials,
    meta,
  };
}
