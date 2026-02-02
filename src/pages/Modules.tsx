import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SlidersHorizontal } from "lucide-react";
import { MaterialGrid } from "@/components/library/MaterialGrid";
import { useAppContext } from "@/components/layout/AppShell";
import { useFavorites } from "@/hooks/useFavorites";
import { useMeta } from "@/hooks/useMeta";
import { FilterState, Material } from "@/types";
import { formatMaterialType, normalizeText } from "@/utils/formatters";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const defaultFilters: FilterState = {
  course: "all",
  year: "all",
  semester: "all",
  type: "all",
  sortBy: "recent",
};

type NormalizedMaterial = Material & {
  curso?: string;
  ano?: number;
  estado?: string;
  tipo?: string;
};

function normalizeMaterial(m: NormalizedMaterial) {
  return {
    ...m,
    type: m.type ?? m.tipo,
    course: m.course ?? m.curso,
    year: m.year ?? m.ano,
    status: m.status ?? m.estado ?? "ATIVO",
  };
}

export default function Modules() {
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { getActiveMaterials, getProgress } = useAppContext();
  const { courses, years, semesters } = useMeta();

  const [filters, setFilters] = useState<FilterState>({
    ...defaultFilters,
    course: "all",
    type: "MODULO",
  });
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(12);

  const allMaterialsRaw = getActiveMaterials();
  const allMaterials = useMemo(() => allMaterialsRaw.map(normalizeMaterial), [allMaterialsRaw]);

  const filteredMaterials = useMemo(() => {
    const s = normalizeText(search.trim());

    return allMaterials
      .filter((m) => {
        if (filters.course !== "all" && m.course !== filters.course) return false;
        if (filters.year !== "all" && String(m.year ?? "") !== filters.year) return false;
        if (filters.semester !== "all" && String(m.semester ?? "") !== filters.semester) return false;
        if (filters.type !== "all" && m.type !== filters.type) return false;
        if (
          s &&
          !(
            normalizeText(String(m.title ?? "")).includes(s) ||
            normalizeText(String(m.course ?? "")).includes(s) ||
            (m.description ? normalizeText(m.description).includes(s) : false)
          )
        )
          return false;
        return true;
      })
      .sort((a, b) => {
        switch (filters.sortBy) {
          case "az":
            return a.title.localeCompare(b.title);
          case "za":
            return b.title.localeCompare(a.title);
          case "oldest":
            return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          default:
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
      });
  }, [allMaterials, filters, search]);

  const pagedMaterials = useMemo(
    () => filteredMaterials.slice(0, visibleCount),
    [filteredMaterials, visibleCount]
  );

  const hasActiveFilters =
    filters.course !== "all" ||
    filters.year !== "all" ||
    filters.semester !== "all" ||
    filters.type !== "all" ||
    filters.sortBy !== "recent";

  const clearFilters = () =>
    setFilters({ ...defaultFilters, course: "all", type: "MODULO" });

  const filtersPanel = (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Curso</p>
        <Select value={filters.course} onValueChange={(v) => setFilters((prev) => ({ ...prev, course: v }))}>
          <SelectTrigger className="mt-2 w-full bg-card">
            <SelectValue placeholder="Curso" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os cursos</SelectItem>
            {courses.data.map((course) => (
              <SelectItem key={course} value={course}>
                {course}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Ano</p>
        <Select value={filters.year} onValueChange={(v) => setFilters((prev) => ({ ...prev, year: v }))}>
          <SelectTrigger className="mt-2 w-full bg-card">
            <SelectValue placeholder="Ano" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os anos</SelectItem>
            {years.data.map((year) => (
              <SelectItem key={year} value={String(year)}>
                {year}º Ano
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Semestre</p>
        <Select value={filters.semester} onValueChange={(v) => setFilters((prev) => ({ ...prev, semester: v }))}>
          <SelectTrigger className="mt-2 w-full bg-card">
            <SelectValue placeholder="Semestre" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os semestres</SelectItem>
            {semesters.data.map((semester) => (
              <SelectItem key={semester} value={String(semester)}>
                {semester}º Semestre
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Tipo</p>
        <Select value={filters.type} onValueChange={(v) => setFilters((prev) => ({ ...prev, type: v }))}>
          <SelectTrigger className="mt-2 w-full bg-card">
            <SelectValue placeholder="Tipo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="MODULO">Módulos</SelectItem>
            <SelectItem value="LIVRO">{formatMaterialType("LIVRO")}</SelectItem>
            <SelectItem value="ARTIGO_CIENTIFICO">{formatMaterialType("ARTIGO_CIENTIFICO")}</SelectItem>
            <SelectItem value="ARTIGO_REVISTA">{formatMaterialType("ARTIGO_REVISTA")}</SelectItem>
            <SelectItem value="MANUAL">{formatMaterialType("MANUAL")}</SelectItem>
            <SelectItem value="TEMA_TRANSVERSAL">{formatMaterialType("TEMA_TRANSVERSAL")}</SelectItem>
            <SelectItem value="APOSTILA">{formatMaterialType("APOSTILA")}</SelectItem>
            <SelectItem value="RELATORIO_TECNICO">{formatMaterialType("RELATORIO_TECNICO")}</SelectItem>
            <SelectItem value="TESE">{formatMaterialType("TESE")}</SelectItem>
            <SelectItem value="DISSERTACAO">{formatMaterialType("DISSERTACAO")}</SelectItem>
            <SelectItem value="OUTROS">{formatMaterialType("OUTROS")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="pt-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={clearFilters}
          disabled={!hasActiveFilters}
          className="w-full justify-start text-muted-foreground hover:text-foreground"
        >
          Limpar filtros
        </Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-foreground">Módulos</h1>
          <p className="text-sm text-muted-foreground">
            {filteredMaterials.length} módulos encontrados
          </p>
        </div>
        <Button variant="outline" onClick={() => navigate("/app")}>
          Voltar ao painel
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="rounded-xl border bg-card/60 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">Filtros</h2>
              {hasActiveFilters && (
                <span className="text-xs text-muted-foreground">Ativos</span>
              )}
            </div>
            <div className="mt-5">{filtersPanel}</div>
          </div>
        </aside>

        <section className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Pesquisar módulos..."
              className="w-full sm:max-w-md"
            />
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={filters.sortBy}
                onValueChange={(v) => setFilters((prev) => ({ ...prev, sortBy: v }))}
              >
                <SelectTrigger className="w-[170px] bg-card">
                  <SelectValue placeholder="Ordenar" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="recent">Mais recentes</SelectItem>
                  <SelectItem value="oldest">Mais antigos</SelectItem>
                  <SelectItem value="az">A–Z</SelectItem>
                  <SelectItem value="za">Z–A</SelectItem>
                </SelectContent>
              </Select>

              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="outline" className="lg:hidden">
                    <SlidersHorizontal className="mr-2 h-4 w-4" />
                    Filtros
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-[85vw] max-w-sm">
                  <SheetHeader>
                    <SheetTitle>Filtros</SheetTitle>
                  </SheetHeader>
                  <div className="mt-6">{filtersPanel}</div>
                </SheetContent>
              </Sheet>
            </div>
          </div>

          <MaterialGrid
            materials={pagedMaterials}
            isLoading={false}
            error={null}
            isFavorite={isFavorite}
            onToggleFavorite={toggleFavorite}
            onRetry={() => {}}
            getProgress={getProgress}
          />

          {filteredMaterials.length > visibleCount && (
            <div className="flex justify-center">
              <Button variant="outline" onClick={() => setVisibleCount((c) => c + 12)}>
                Carregar mais
              </Button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
