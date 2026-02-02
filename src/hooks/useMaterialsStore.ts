import { useState, useCallback, useEffect } from 'react';
import { Material, MaterialType, MaterialStatus, MaterialKind, MaterialVisibility, PublicationType } from '@/types';
import { SAMPLE_PDF_URL } from '@/data/mockData';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { resolveMaterialCoverUrl, resolveMaterialPdfUrl } from '@/lib/urls';


interface NewMaterial {
  title: string;
  type: MaterialType;
  course: string;
  year?: number;
  semester?: number;
  visibility: 'PUBLICO' | 'PRIVADO';
  description?: string;
  author?: string;
  publicationYear?: number;
  pdfFile?: File;
  coverFile?: File;
}

interface UpdateMaterial {
  title?: string;
  type?: MaterialType;
  course?: string;
  year?: number;
  semester?: number;
  visibility?: MaterialVisibility;
  description?: string;
  author?: string;
  publicationYear?: number;
  status?: MaterialStatus;
}

export function useMaterialsStore() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!isAuthenticated) return;
      try {
        const response = await api.materials.list({});
        const list = Array.isArray(response) ? response : response.materials ?? [];
        const normalized = list
          .map((item) => normalizeMaterial(item as ApiMaterial))
          .filter((item): item is Material => Boolean(item));
        if (!cancelled) {
          setMaterials(normalized);
        }
      } catch {
        // ignore loading errors
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const addMaterial = useCallback((data: NewMaterial): Material => {
    const tempId = `material-${Date.now()}`;
    const newMaterial: Material = {
      id: tempId,
      title: data.title,
      kind: data.type === 'MODULO' ? 'MODULO' : 'PUBLICACAO',
      materialType: data.type === 'MODULO' ? undefined : (data.type as PublicationType),
      type: data.type,
      visibility: data.visibility,
      status: 'ATIVO',
      course: data.course,
      year: data.year,
      semester: data.semester,
      description: data.description,
      pdfUrl: SAMPLE_PDF_URL,
      createdAt: new Date().toISOString().split('T')[0],
      isFavorite: false,
      pageCount: Math.floor(Math.random() * 200) + 50,
      imageUrl: data.coverFile ? URL.createObjectURL(data.coverFile) : undefined,
    };

    setMaterials(prev => [newMaterial, ...prev]);
    const formData = new FormData();
    formData.append('titulo', data.title);
    formData.append('kind', newMaterial.kind);
    formData.append('visibility', newMaterial.visibility);
    formData.append('curso', data.course);
    if (data.year) formData.append('ano', String(data.year));
    if (data.semester) formData.append('semestre', String(data.semester));
    if (data.description) formData.append('descricao', data.description);
    if (newMaterial.materialType) formData.append('materialType', newMaterial.materialType);
    if (data.author) formData.append('autor', data.author);
    if (data.publicationYear) formData.append('anoPublicacao', String(data.publicationYear));
    if (data.pdfFile) formData.append('pdf', data.pdfFile);
    if (data.coverFile) formData.append('capa', data.coverFile);
    const getSafeErrorMessage = (err: unknown) => {
      const code = (err as { code?: string })?.code;
      const raw = err instanceof Error ? err.message : '';
      const codeMap: Record<string, string> = {
        PDF_REQUIRED: 'PDF é obrigatório',
        COVER_REQUIRED: 'Capa é obrigatória para MODULO',
        MATERIAL_TYPE_REQUIRED: 'materialType é obrigatório para PUBLICACAO',
        INVALID_PDF: 'PDF inválido',
        INVALID_COVER: 'Capa inválida',
        INVALID_COVER_SIGNATURE: 'Capa inválida',
      };
      if (code && codeMap[code]) return codeMap[code];
      if (raw === 'Erro ao criar material.') return raw;
      if (raw.includes('PDF inválido')) return 'PDF inválido';
      if (raw.includes('Capa inválida')) return 'Capa inválida';
      const ref = Math.random().toString(36).slice(2, 8).toUpperCase();
      // Keep details out of the UI, but log for debugging.
      console.error('[upload] falha ao publicar', { ref, err });
      return `Falha ao publicar o material. Referência: ${ref}`;
    };

    api.materials
      .create(formData)
      .then((created) => {
        const normalized = normalizeMaterial(created as ApiMaterial);
        if (!normalized) return;
        const resolved = {
          ...normalized,
          imageUrl: normalized.imageUrl ?? resolveMaterialCoverUrl(normalized.id),
          pdfUrl: normalized.pdfUrl ?? resolveMaterialPdfUrl(normalized.id),
        };
        setMaterials((prev) =>
          prev.map((m) => (m.id === tempId ? { ...resolved, imageUrl: resolved.imageUrl ?? m.imageUrl } : m))
        );
      })
      .catch((err) => {
        setMaterials((prev) => prev.filter((m) => m.id !== tempId));
        toast.error(getSafeErrorMessage(err));
      });
    return newMaterial;
  }, []);

  const updateMaterial = useCallback((id: string, data: UpdateMaterial) => {
    setMaterials(prev =>
      prev.map(m => {
        if (m.id !== id) return m;
        const nextType = data.type ?? m.type;
        const nextKind = nextType === 'MODULO' ? 'MODULO' : 'PUBLICACAO';
        const nextMaterialType = nextKind === 'PUBLICACAO' ? (nextType as PublicationType) : undefined;
        const nextVisibility = data.visibility ?? (nextKind === 'MODULO' ? 'PRIVADO' : m.visibility);
        return {
          ...m,
          ...data,
          kind: nextKind,
          materialType: nextMaterialType,
          visibility: nextVisibility,
        };
      })
    );
    const payload: Record<string, unknown> = {};
    if (data.title) payload.titulo = data.title;
    if (data.type) {
      payload.kind = data.type === 'MODULO' ? 'MODULO' : 'PUBLICACAO';
      if (data.type !== 'MODULO') payload.materialType = data.type;
    }
    if (data.course) payload.curso = data.course;
    if (data.year) payload.ano = data.year;
    if (data.semester) payload.semestre = data.semester;
    if (data.visibility) payload.visibility = data.visibility;
    if (data.description) payload.descricao = data.description;
    if (data.author) payload.autor = data.author;
    if (data.publicationYear) payload.anoPublicacao = data.publicationYear;
    api.materials.update(id, payload).catch(() => {
      // keep optimistic update
    });
  }, []);

  const updateMaterialStatus = useCallback((id: string, status: MaterialStatus) => {
    setMaterials(prev => 
      prev.map(m => m.id === id ? { ...m, status } : m)
    );
    api.materials.updateStatus(id, status).catch(() => {
      // keep optimistic update
    });
  }, []);

  const deleteMaterial = useCallback((id: string) => {
    setMaterials(prev => prev.filter(m => m.id !== id));
    api.materials.remove(id).catch(() => {
      // keep optimistic delete
    });
  }, []);

  const getActiveMaterials = useCallback(() => {
    return materials.filter(m => m.status === 'ATIVO');
  }, [materials]);

  const getMaterialById = useCallback((id: string) => {
    return materials.find(m => m.id === id);
  }, [materials]);

  return {
    materials,
    addMaterial,
    updateMaterial,
    updateMaterialStatus,
    deleteMaterial,
    getActiveMaterials,
    getMaterialById,
  };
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
