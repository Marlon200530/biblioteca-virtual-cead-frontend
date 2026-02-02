import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, BookmarkPlus, X } from "lucide-react";
import { useMaterials } from '@/hooks/useMaterials';
import { useFavorites } from '@/hooks/useFavorites';
import { useAppContext } from '@/components/layout/AppShell';
import { useMeta } from "@/hooks/useMeta";
import { FilterState } from '@/types';
import { MaterialGrid } from '@/components/library/MaterialGrid';
import { formatMaterialType } from "@/utils/formatters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import {
  readSavedFilters,
  removeSavedFilter,
  saveFilters,
  SavedFilterPreset,
} from "@/utils/searchStorage";

const defaultFilters: FilterState = {
  course: 'all',
  year: 'all',
  semester: 'all',
  type: 'all',
  sortBy: 'recent',
};

export default function Search() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const recentOnly = searchParams.get('recent') === '1';
  const buildFiltersFromParams = (params: URLSearchParams): FilterState => {
    const course = params.get('course') || defaultFilters.course;
    const year = params.get('year') || defaultFilters.year;
    const semester = params.get('semester') || defaultFilters.semester;
    const type = params.get('type') || defaultFilters.type;
    const sortBy = params.get('sortBy') || defaultFilters.sortBy;
    return { course, year, semester, type, sortBy };
  };
  
  const [filters, setFilters] = useState<FilterState>(() => buildFiltersFromParams(searchParams));
  const [page, setPage] = useState(1);
  const [limit] = useState(24);
  const [presetName, setPresetName] = useState('');
  const [savedFilters, setSavedFilters] = useState<SavedFilterPreset[]>([]);
  const { isFavorite, toggleFavorite } = useFavorites();
  const { getProgress } = useAppContext();
  const { courses, years, semesters } = useMeta();
  
  const { materials, isLoading, error, refetch, meta } = useMaterials({ 
    filters, 
    searchQuery: query,
    page,
    limit,
    recentOnly,
  });

  const handleFilterChange = (key: keyof FilterState, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleClearFilters = () => {
    setFilters(defaultFilters);
  };

  useEffect(() => {
    setPage(1);
  }, [query, recentOnly, filters.course, filters.year, filters.semester, filters.type, filters.sortBy]);

  useEffect(() => {
    setFilters(buildFiltersFromParams(searchParams));
  }, [searchParams]);

  useEffect(() => {
    setSavedFilters(readSavedFilters());
  }, []);

  const hasActiveFilters =
    filters.course !== "all" ||
    filters.year !== "all" ||
    filters.semester !== "all" ||
    filters.type !== "all" ||
    filters.sortBy !== "recent";

  const activeFilterChips = useMemo(() => {
    const chips: { label: string; value: string }[] = [];
    if (filters.course !== "all") chips.push({ label: "Curso", value: filters.course });
    if (filters.year !== "all") chips.push({ label: "Ano", value: `${filters.year}º` });
    if (filters.semester !== "all") chips.push({ label: "Semestre", value: `${filters.semester}º` });
    if (filters.type !== "all") chips.push({ label: "Tipo", value: formatMaterialType(filters.type) });
    return chips;
  }, [filters.course, filters.year, filters.semester, filters.type]);

  const handleSaveFilters = () => {
    const cleanName = presetName.trim() || `Filtro ${savedFilters.length + 1}`;
    const updated = saveFilters(cleanName, filters);
    setSavedFilters(updated);
    setPresetName('');
  };

  const handleApplyPreset = (preset: SavedFilterPreset) => {
    setFilters(preset.filters);
  };

  const handleRemovePreset = (id: string) => {
    setSavedFilters(removeSavedFilter(id));
  };


  const filtersPanel = (
    <div className="space-y-5">
      <div className="lg:hidden">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Ordenar</p>
        <Select value={filters.sortBy} onValueChange={(v) => handleFilterChange("sortBy", v)}>
          <SelectTrigger className="mt-2 w-full bg-card">
            <SelectValue placeholder="Ordenar" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="recent">Mais recentes</SelectItem>
            <SelectItem value="oldest">Mais antigos</SelectItem>
            <SelectItem value="az">A–Z</SelectItem>
            <SelectItem value="za">Z–A</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Curso</p>
        <Select value={filters.course} onValueChange={(v) => handleFilterChange("course", v)}>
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
        <Select value={filters.year} onValueChange={(v) => handleFilterChange("year", v)}>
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
        <Select value={filters.semester} onValueChange={(v) => handleFilterChange("semester", v)}>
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
        <Select value={filters.type} onValueChange={(v) => handleFilterChange("type", v)}>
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
          onClick={handleClearFilters}
          disabled={!hasActiveFilters}
          className="w-full justify-start text-muted-foreground hover:text-foreground"
        >
          Limpar filtros
        </Button>
      </div>
      <div className="pt-4 border-t border-border/60 space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Guardar filtros
          </p>
          <span className="text-xs text-muted-foreground">
            {savedFilters.length} guardado(s)
          </span>
        </div>
        <div className="flex gap-2">
          <Input
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder="Nome do filtro"
            className="bg-card"
          />
          <Button
            type="button"
            variant="secondary"
            onClick={handleSaveFilters}
            disabled={!hasActiveFilters}
          >
            <BookmarkPlus className="mr-2 h-4 w-4" />
            Guardar
          </Button>
        </div>
        <div className="rounded-lg border border-border/60 bg-card/60 p-2 max-h-56 overflow-auto">
          {savedFilters.length === 0 ? (
            <p className="text-xs text-muted-foreground px-2 py-3">Sem filtros guardados.</p>
          ) : (
            <div className="grid gap-2">
              {savedFilters.map((preset) => (
                <div
                  key={preset.id}
                  className="flex items-center justify-between rounded-md border border-border/60 bg-background px-3 py-2 text-sm hover:border-primary/40 transition"
                >
                  <button
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    className="text-left font-medium text-foreground hover:text-primary truncate"
                    title={preset.name}
                  >
                    {preset.name}
                  </button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemovePreset(preset.id)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Cabeçalho*/}
      <div>
        <h1 className="text-3xl font-bold text-foreground">
          {recentOnly ? (
            "Recentemente lidos"
          ) : query ? (
            <>Resultados para "<span className="text-primary">{query}</span>"</>
          ) : (
            'Todos os Materiais'
          )}
        </h1>
        <p className="text-muted-foreground mt-1">
          {isLoading ? 'A carregar...' : `${meta.total} resultado(s) encontrado(s)`}
        </p>
        {activeFilterChips.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {activeFilterChips.length > 0 && (
              <>
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Filtros ativos
                </span>
                {activeFilterChips.map((chip) => (
                  <Badge key={`${chip.label}-${chip.value}`} variant="outline">
                    {chip.label}: {chip.value}
                  </Badge>
                ))}
                <Button variant="ghost" size="sm" onClick={handleClearFilters}>
                  Limpar
                </Button>
              </>
            )}
          </div>
        )}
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
            <div className="flex flex-wrap items-center gap-2">
              <div className="hidden sm:block">
                <Select
                  value={filters.sortBy}
                  onValueChange={(v) => handleFilterChange("sortBy", v)}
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
              </div>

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
            materials={materials}
            isLoading={isLoading}
            error={error}
            isFavorite={isFavorite}
            onToggleFavorite={toggleFavorite}
            onRetry={refetch}
            getProgress={getProgress}
          />
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Página {meta.page} de {Math.max(1, Math.ceil(meta.total / meta.limit))}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1 || isLoading}
              >
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => p + 1)}
                disabled={isLoading || meta.page * meta.limit >= meta.total}
              >
                Seguinte
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
