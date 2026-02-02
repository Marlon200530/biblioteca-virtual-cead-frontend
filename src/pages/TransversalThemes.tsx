import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { SlidersHorizontal } from "lucide-react";

import { Material } from "@/types";
import { api } from "@/lib/api";
import { useFavorites } from "@/hooks/useFavorites";
import { useAppContext } from "@/components/layout/AppShell";
import { MaterialGrid } from "@/components/library/MaterialGrid";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { normalizeText } from "@/utils/formatters";

type ApiMaterial = Partial<Material> & {
  id?: string;
  titulo?: string;
  descricao?: string;
  tipo?: string;
  kind?: string;
  visibility?: string;
  material_type?: string;
  curso?: string;
  ano?: number;
  semestre?: number;
  autor?: string;
  ano_publicacao?: number;
  created_at?: string;
  updated_at?: string;
};

function normalizeMaterial(item: ApiMaterial): Material | null {
  const title = item.title ?? item.titulo;
  if (!item.id || !title) return null;
  return {
    id: item.id,
    title,
    kind: (item.kind ?? "PUBLICACAO") as Material["kind"],
    materialType: (item.materialType ?? item.material_type ?? "TEMA_TRANSVERSAL") as Material["materialType"],
    type: (item.type ?? item.tipo ?? "TEMA_TRANSVERSAL") as Material["type"],
    visibility: (item.visibility ?? "PRIVADO") as Material["visibility"],
    status: (item.status ?? "ATIVO") as Material["status"],
    course: item.course ?? item.curso ?? "—",
    year: item.year ?? item.ano,
    semester: item.semester ?? item.semestre,
    author: item.author ?? item.autor,
    publicationYear: item.publicationYear ?? item.ano_publicacao,
    imageUrl: item.imageUrl,
    pdfUrl: item.pdfUrl,
    createdAt: item.createdAt ?? item.created_at ?? new Date().toISOString().split("T")[0],
    isFavorite: item.isFavorite ?? false,
    description: item.description ?? item.descricao,
    pageCount: item.pageCount,
  };
}

export default function TransversalThemes() {
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { getProgress } = useAppContext();
  const [materials, setMaterials] = useState<Material[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const load = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await api.materials.transversalThemes();
      const list = Array.isArray(response) ? response : response.data ?? [];
      const normalized = list
        .map((item) => normalizeMaterial(item as ApiMaterial))
        .filter((item): item is Material => Boolean(item));
      setMaterials(normalized);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar materiais.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const query = normalizeText(search.trim());
    if (!query) return materials;
    return materials.filter((m) =>
      normalizeText(m.title).includes(query) ||
      normalizeText(m.course).includes(query) ||
      (m.description ? normalizeText(m.description).includes(query) : false)
    );
  }, [materials, search]);

  return (
    <div className="min-h-screen bg-background">
      <div className="page-container py-8 space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Temas transversais</h1>
            <p className="text-muted-foreground">
              Materiais transversais do seu curso.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative w-full sm:w-72">
              <Input
                placeholder="Pesquisar..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bg-card"
              />
            </div>
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <SlidersHorizontal className="w-4 h-4" />
                  Filtros
                </Button>
              </SheetTrigger>
              <SheetContent>
                <SheetHeader>
                  <SheetTitle>Temas transversais</SheetTitle>
                </SheetHeader>
                <div className="mt-6 text-sm text-muted-foreground">
                  Esta secção mostra apenas materiais transversais privados do seu curso.
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>

        <MaterialGrid
          materials={filtered}
          isLoading={isLoading}
          error={error}
          onRetry={load}
          isFavorite={isFavorite}
          onToggleFavorite={(id) => toggleFavorite(id)}
          getProgress={getProgress}
        />
        <div className="pt-4">
          <Button variant="outline" onClick={() => navigate("/app")}>
            Voltar à biblioteca
          </Button>
        </div>
      </div>
    </div>
  );
}
